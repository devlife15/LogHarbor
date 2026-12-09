import { getEnvConfig } from "../configs";
import type { LoggerConfig, LogPayload } from "../types";

export interface OMLTransportOptions extends LoggerConfig {
  baseUrl?: string;
  headers?: Record<string, string>;
  flushInterval?: number;
  maxBatchSize?: number;
  maxBufferSize?: number;
  maxRetries?: number;
  timeoutMs?: number;
}

export class OMLTransport {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly appName: string;
  private readonly environment: string;
  private readonly headers: Record<string, string>;
  private readonly flushInterval: number;
  private readonly maxBatchSize: number;
  private readonly maxBufferSize: number;
  private readonly maxRetries: number;
  private readonly timeoutMs: number;

  private buffer: LogPayload[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private isFlushing = false;
  private shuttingDown = false;

  constructor(options: OMLTransportOptions) {
    const envConfig = getEnvConfig();
    const defaultEnv =
      typeof process !== "undefined" && process.env?.NODE_ENV
        ? process.env.NODE_ENV
        : "development";

    this.baseUrl = (options.baseUrl ?? envConfig.baseUrl).replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.appName = options.appName ?? "default-app";
    this.environment = options.environment ?? defaultEnv;
    this.flushInterval = options.flushInterval ?? 2000;
    this.maxBatchSize = options.maxBatchSize ?? 50;
    this.maxBufferSize = options.maxBufferSize ?? 1000;
    this.maxRetries = options.maxRetries ?? 3;
    this.timeoutMs = options.timeoutMs ?? 5000;

    this.headers = {
      "Content-Type": "application/json",
      "x-api-key": this.apiKey,
      ...(this.appName ? { "x-lh-app-name": this.appName } : {}),
      ...(this.environment ? { "x-lh-env": this.environment } : {}),
      ...options.headers,
    };

    this.startTimer();
    this.setupGracefulShutdown();
  }

  private startTimer(): void {
    if (this.timer) return;

    this.timer = setInterval(() => {
      void this.flush();
    }, this.flushInterval);

    // Prevent the flush interval from keeping Node processes alive on exit
    if (typeof this.timer === "object" && "unref" in this.timer) {
      this.timer.unref();
    }
  }

  private setupGracefulShutdown(): void {
    if (typeof process === "undefined" || typeof process.once !== "function") {
      return;
    }

    const handleSignal = () => {
      void this.shutdown();
    };

    process.once("beforeExit", handleSignal);
    process.once("SIGINT", handleSignal);
    process.once("SIGTERM", handleSignal);
  }

  public send(payload: LogPayload): void {
    if (this.shuttingDown) return;

    const enriched: LogPayload = {
      ...payload,
      appName: payload.appName ?? this.appName,
      environment: payload.environment ?? this.environment,
      ingested_at: payload.ingested_at ?? Date.now(),
      timestamps: {
        event_time: payload.timestamps?.event_time ?? new Date().toISOString(),
        ...(payload.timestamps?.ingest_time
          ? { ingest_time: payload.timestamps.ingest_time }
          : {}),
      },
    };

    // Bounded buffer: drop oldest event under sustained backpressure to prevent OOM
    if (this.buffer.length >= this.maxBufferSize) {
      this.buffer.shift();
    }

    this.buffer.push(enriched);

    if (this.buffer.length >= this.maxBatchSize) {
      void this.flush();
    }
  }

  public async flush(): Promise<void> {
    if (this.isFlushing || this.buffer.length === 0) return;

    this.isFlushing = true;
    const batch = this.buffer.splice(0, this.maxBatchSize);

    try {
      const ok = await this.sendBatchWithRetry(batch);
      if (!ok) {
        this.requeue(batch);
      }
    } catch {
      // Never crash the host application on transport failure
      this.requeue(batch);
    } finally {
      this.isFlushing = false;
    }
  }

  private requeue(batch: LogPayload[]): void {
    const available = Math.max(0, this.maxBufferSize - this.buffer.length);
    if (available === 0) return;
    const toRestore = batch.slice(-available);
    this.buffer.unshift(...toRestore);
  }

  private async sendBatchWithRetry(batch: LogPayload[]): Promise<boolean> {
    let attempt = 0;

    while (attempt <= this.maxRetries) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const res = await fetch(`${this.baseUrl}/logs/send`, {
          method: "POST",
          headers: this.headers,
          body: JSON.stringify({ logs: batch }),
          keepalive: true,
          signal: controller.signal,
        });

        clearTimeout(timeout);

        if (res.ok) return true;

        // Do not retry 4xx errors (bad API key, validation failure, etc.)
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          return true;
        }
      } catch {
        clearTimeout(timeout);
      }

      attempt += 1;
      if (attempt <= this.maxRetries) {
        const backoffMs = Math.min(200 * 2 ** (attempt - 1), 2000);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }

    return false;
  }

  public async shutdown(): Promise<void> {
    if (this.shuttingDown) return;
    this.shuttingDown = true;

    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }

    while (this.buffer.length > 0) {
      const before = this.buffer.length;
      await this.flush();
      // Stop looping if flush could not drain (e.g. backend unreachable)
      if (this.buffer.length >= before) break;
    }
  }

  private buildQueryString(filters?: Record<string, any>): string {
    if (!filters) return "";
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value));
      }
    }
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  private getReadHeaders(): Record<string, string> {
    return {
      "x-api-key": this.apiKey,
      ...(this.appName ? { "x-lh-app-name": this.appName } : {}),
      ...(this.environment ? { "x-lh-env": this.environment } : {}),
    };
  }

  public async get(filters?: Record<string, any>) {
    const headers = this.getReadHeaders();
    const qs = this.buildQueryString(filters);

    const res = await fetch(`${this.baseUrl}/logs${qs}`, { headers });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`LH get failed (${res.status}): ${text.slice(0, 200)}`);
    }
    return res.json();
  }

  public stream(filters?: Record<string, any>): {
    body: ReadableStream<Uint8Array>;
  } {
    const qs = this.buildQueryString(filters);
    const url = `${this.baseUrl}/logs/stream${qs}`;
    const headers = this.getReadHeaders();

    const abortController = new AbortController();

    const readable = new ReadableStream<Uint8Array>({
      start: async (controller) => {
        try {
          const res = await fetch(url, {
            headers,
            signal: abortController.signal,
          });

          if (!res.ok || !res.body) {
            const text = await res.text().catch(() => "");
            controller.error(
              new Error(
                `Upstream stream unavailable (${res.status}): ${text.slice(0, 200)}`,
              ),
            );
            return;
          }

          const reader = res.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) controller.enqueue(value);
          }
          controller.close();
        } catch (error) {
          if (!abortController.signal.aborted) {
            controller.error(error);
          }
        }
      },
      cancel() {
        abortController.abort();
      },
    });
    return {
      body: readable,
    };
  }
}
