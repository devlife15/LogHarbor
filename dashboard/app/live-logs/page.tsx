"use client";

import * as React from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Clipboard,
  Layers,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Send,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth, useUser } from "@clerk/nextjs";
import { AppShell } from "@/components/shell/app-shell";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import {
  SeverityTag,
  StatusPill,
  type LogSeverity,
} from "@/components/ui/status-pill";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { MetricStrip } from "@/components/ui/metric-strip";
import {
  HairlineTable,
  HairlineTableBody,
  HairlineTableCell,
  HairlineTableEmpty,
  HairlineTableHead,
  HairlineTableHeader,
  HairlineTableRow,
} from "@/components/ui/hairline-table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type LogLevel =
  | "error"
  | "warning"
  | "info"
  | "debug"
  | "success"
  | "audit"
  | "metric";

type LevelFilter = "all" | LogLevel;
type StreamStatus = "connecting" | "connected" | "paused" | "disconnected";
type InspectorTab = "formatted" | "raw";

interface RawLogRecord {
  keyId?: string;
  userId?: string;
  type?: string;
  message?: string;
  appName?: string;
  environment?: string;
  importance?: number | string | null;
  subsystem?: string | null;
  service?: string | null;
  operation?: string | null;
  track?: string | Record<string, unknown> | null;
  security?: string | Record<string, unknown> | null;
  metrics?: string | Record<string, unknown> | null;
  timestamp?: string | number;
  ingested_at?: string | number;
}

interface LogEntry {
  id: string;
  tsMs: number;
  timeShort: string;
  timeExact: string;
  level: LogLevel;
  severityTag: LogSeverity;
  appName: string;
  service: string | null;
  environment: string;
  importance: string | null;
  subsystem: string | null;
  operation: string | null;
  keyId: string | null;
  message: string;
  track: unknown;
  security: unknown;
  metrics: unknown;
  raw: RawLogRecord;
}

const MAX_BUFFERED_LOGS = 1000;

const TIME_SHORT_FMT = new Intl.DateTimeFormat("en-US", {
  hour12: false,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const TIME_EXACT_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
  hour12: false,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const IMPORTANCE_LABELS: Record<number, string> = {
  4: "critical",
  3: "high",
  2: "medium",
  1: "low",
};

const LEVEL_TO_TAG: Record<LogLevel, LogSeverity> = {
  error: "ERROR",
  warning: "WARN",
  info: "INFO",
  debug: "DEBUG",
  success: "SUCCESS",
  audit: "AUDIT",
  metric: "METRIC",
};

function normalizeLevel(raw?: string): LogLevel {
  const lower = (raw ?? "info").toLowerCase();
  if (lower === "warn" || lower === "warning") return "warning";
  if (
    lower === "error" ||
    lower === "info" ||
    lower === "debug" ||
    lower === "success" ||
    lower === "audit" ||
    lower === "metric"
  ) {
    return lower;
  }
  return "info";
}

function normalizeTimestampMs(raw?: string | number): number {
  if (typeof raw === "number" && !Number.isNaN(raw)) {
    return raw > 1e12 ? raw : raw * 1000;
  }
  if (typeof raw === "string" && raw.trim()) {
    // Handle ClickHouse DateTime string "YYYY-MM-DD HH:MM:SS" as UTC
    const isoLike = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(raw)
      ? `${raw.replace(" ", "T")}Z`
      : raw;
    const parsed = Date.parse(isoLike);
    if (!Number.isNaN(parsed)) return parsed;
    const num = Number(raw);
    if (!Number.isNaN(num)) return num > 1e12 ? num : num * 1000;
  }
  return Date.now();
}

function safeParseJson(val: unknown): unknown {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val !== "string") return val;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}

let rowCounter = 0;

function toLogEntry(raw: RawLogRecord): LogEntry {
  rowCounter += 1;
  const tsMs = normalizeTimestampMs(raw.timestamp);
  const date = new Date(tsMs);
  const level = normalizeLevel(raw.type);

  const importance =
    typeof raw.importance === "number"
      ? (IMPORTANCE_LABELS[raw.importance] ?? String(raw.importance))
      : raw.importance
        ? String(raw.importance)
        : null;

  return {
    id: `${tsMs}-${raw.keyId ?? "k"}-${rowCounter}`,
    tsMs,
    timeShort: TIME_SHORT_FMT.format(date),
    timeExact: TIME_EXACT_FMT.format(date),
    level,
    severityTag: LEVEL_TO_TAG[level],
    appName: raw.appName || "default-app",
    service: raw.service ?? null,
    environment: raw.environment || "development",
    importance,
    subsystem: raw.subsystem ?? null,
    operation: raw.operation ?? null,
    keyId: raw.keyId ?? null,
    message: raw.message ?? "",
    track: safeParseJson(raw.track),
    security: safeParseJson(raw.security),
    metrics: safeParseJson(raw.metrics),
    raw,
  };
}

export default function LiveLogsPage() {
  const { isLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();

  const [logs, setLogs] = React.useState<LogEntry[]>([]);
  const [status, setStatus] = React.useState<StreamStatus>("connecting");
  const [paused, setPaused] = React.useState(false);
  const [reconnectTick, setReconnectTick] = React.useState(0);

  const [levelFilter, setLevelFilter] = React.useState<LevelFilter>("all");
  const [search, setSearch] = React.useState("");
  const [selected, setSelected] = React.useState<LogEntry | null>(null);
  const [inspectorTab, setInspectorTab] =
    React.useState<InspectorTab>("formatted");
  const [copiedJson, setCopiedJson] = React.useState(false);
  const [isEmittingTest, setIsEmittingTest] = React.useState(false);

  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;

  // Live SSE reader using fetch + Clerk Bearer header (never leaks JWT in URL)
  React.useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    if (paused) {
      setStatus("paused");
      return;
    }

    const controller = new AbortController();
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    const connect = async () => {
      setStatus("connecting");
      try {
        const token = await getToken();
        if (!active || !token) return;

        const baseUrl = process.env.NEXT_PUBLIC_SERVER_URI;
        const res = await fetch(`${baseUrl}/logs/stream?limit=200`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "text/event-stream",
          },
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error(`Stream error (${res.status})`);
        }

        if (!active) return;
        setStatus("connected");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (active) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";

          for (const frame of frames) {
            const dataLines = frame
              .split("\n")
              .filter((line) => line.startsWith("data:"))
              .map((line) => line.slice(5).trim());

            if (dataLines.length === 0) continue;

            try {
              const event = JSON.parse(dataLines.join("\n")) as {
                type: "initial" | "live";
                logs?: RawLogRecord[];
              };

              const incoming = (event.logs ?? []).map(toLogEntry);

              if (event.type === "initial") {
                // Show newest first for immediate scannability
                setLogs([...incoming].reverse().slice(0, MAX_BUFFERED_LOGS));
              } else if (event.type === "live" && incoming.length > 0) {
                setLogs((prev) =>
                  [...incoming.reverse(), ...prev].slice(0, MAX_BUFFERED_LOGS),
                );
              }
            } catch {
              // Ignore malformed SSE frames
            }
          }
        }

        if (active && !pausedRef.current) {
          setStatus("disconnected");
          reconnectTimer = setTimeout(() => {
            if (active) setReconnectTick((t) => t + 1);
          }, 3000);
        }
      } catch {
        if (!active || controller.signal.aborted) return;
        setStatus("disconnected");
        reconnectTimer = setTimeout(() => {
          if (active) setReconnectTick((t) => t + 1);
        }, 3000);
      }
    };

    void connect();

    return () => {
      active = false;
      controller.abort();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [isLoaded, isSignedIn, paused, reconnectTick, getToken]);

  const counts = React.useMemo(() => {
    const byLevel: Record<LogLevel, number> = {
      error: 0,
      warning: 0,
      info: 0,
      debug: 0,
      success: 0,
      audit: 0,
      metric: 0,
    };
    const services = new Set<string>();
    for (const entry of logs) {
      byLevel[entry.level] += 1;
      services.add(entry.service || entry.appName);
    }
    return { byLevel, serviceCount: services.size };
  }, [logs]);

  const filteredLogs = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (levelFilter !== "all" && entry.level !== levelFilter) return false;
      if (!q) return true;
      return (
        entry.message.toLowerCase().includes(q) ||
        entry.appName.toLowerCase().includes(q) ||
        (entry.service?.toLowerCase().includes(q) ?? false) ||
        entry.environment.toLowerCase().includes(q)
      );
    });
  }, [logs, levelFilter, search]);

  const handleEmitTestLog = async () => {
    setIsEmittingTest(true);
    try {
      const res = await fetch("/api/test");
      if (!res.ok) throw new Error();
      toast.success("Test log emitted", {
        description: "Streaming through NATS JetStream → ClickHouse → SSE.",
      });
    } catch {
      toast.error("Failed to emit test log");
    } finally {
      setIsEmittingTest(false);
    }
  };

  const handleCopyJson = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(selected.raw, null, 2),
      );
      setCopiedJson(true);
      toast.success("Log JSON copied");
      window.setTimeout(() => setCopiedJson(false), 1600);
    } catch {}
  };

  const statusBadge =
    status === "connected" ? (
      <StatusPill tone="success" pulse>
        Live stream
      </StatusPill>
    ) : status === "connecting" ? (
      <StatusPill tone="info">Connecting…</StatusPill>
    ) : status === "paused" ? (
      <StatusPill tone="warning">Paused</StatusPill>
    ) : (
      <StatusPill tone="error">Reconnecting…</StatusPill>
    );

  return (
    <AppShell
      section="Observe"
      title="Realtime Logs"
      headerActions={
        <>
          {statusBadge}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleEmitTestLog()}
                disabled={isEmittingTest}
              >
                <Send />
                {isEmittingTest ? "Sending…" : "Emit test log"}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              Send a sample event via @logharbor/next (/api/test)
            </TooltipContent>
          </Tooltip>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <Play /> : <Pause />}
            {paused ? "Resume" : "Pause"}
          </Button>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Reconnect stream"
                onClick={() => {
                  setPaused(false);
                  setReconnectTick((t) => t + 1);
                }}
              >
                <RefreshCw />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Reconnect & reload tail</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Clear view"
                onClick={() => {
                  setLogs([]);
                  setSelected(null);
                }}
                disabled={logs.length === 0}
              >
                <Trash2 />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Clear visible buffer</TooltipContent>
          </Tooltip>
        </>
      }
    >
      <div className="mx-auto w-full max-w-6xl space-y-5">
        {/* Heading */}
        <div className="space-y-1">
          <h1 className="text-lg font-semibold tracking-[-0.025em] text-foreground">
            Realtime Logs
          </h1>
          <p className="text-xs text-muted-foreground">
            Live tail streamed over Server-Sent Events directly from your NATS
            JetStream ingestion pipeline and ClickHouse store.
          </p>
        </div>

        {/* Elevated KPI Cards */}
        <MetricStrip
          items={[
            {
              label: "Events in buffer",
              value: filteredLogs.length.toLocaleString("en-US"),
              icon: <Radio />,
              accent: "brand",
              sublabel:
                filteredLogs.length === logs.length
                  ? `Showing up to ${MAX_BUFFERED_LOGS}`
                  : `of ${logs.length.toLocaleString("en-US")} buffered`,
            },
            {
              label: "Errors",
              value: counts.byLevel.error.toLocaleString("en-US"),
              icon: <AlertOctagon />,
              accent: counts.byLevel.error > 0 ? "error" : "success",
              delta:
                counts.byLevel.error > 0
                  ? { text: "Needs attention", tone: "error" }
                  : { text: "Clean", tone: "success" },
            },
            {
              label: "Warnings",
              value: counts.byLevel.warning.toLocaleString("en-US"),
              icon: <AlertTriangle />,
              accent: counts.byLevel.warning > 0 ? "warning" : "info",
              delta:
                counts.byLevel.warning > 0
                  ? { text: "Elevated", tone: "warning" }
                  : { text: "Nominal", tone: "neutral" },
            },
            {
              label: "Active services",
              value: counts.serviceCount,
              icon: <Layers />,
              accent: "lime",
              sublabel: "Distinct sources in view",
            },
          ]}
        />

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-full overflow-x-auto">
            <SegmentedControl
              size="sm"
              value={levelFilter}
              onValueChange={setLevelFilter}
              options={[
                { value: "all", label: "All", count: logs.length },
                { value: "error", label: "Error", count: counts.byLevel.error },
                {
                  value: "warning",
                  label: "Warn",
                  count: counts.byLevel.warning,
                },
                { value: "info", label: "Info", count: counts.byLevel.info },
                { value: "debug", label: "Debug", count: counts.byLevel.debug },
                {
                  value: "success",
                  label: "Success",
                  count: counts.byLevel.success,
                },
                { value: "audit", label: "Audit", count: counts.byLevel.audit },
                {
                  value: "metric",
                  label: "Metric",
                  count: counts.byLevel.metric,
                },
              ]}
            />
          </div>

          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter message, service, env..."
            shortcut="/"
            containerClassName="w-64"
          />
        </div>

        {/* Dense Hairline Log Stream */}
        {logs.length === 0 ? (
          <HairlineTableEmpty
            icon={<Radio className="size-4" />}
            title={
              status === "connecting"
                ? "Connecting to live log stream…"
                : "No logs received yet"
            }
            description="Send an event through @logharbor/next or click below to emit a live test event and watch it appear here."
            action={
              <Button
                size="sm"
                onClick={() => void handleEmitTestLog()}
                disabled={isEmittingTest}
              >
                <Send />
                {isEmittingTest ? "Sending…" : "Emit test log"}
              </Button>
            }
          />
        ) : filteredLogs.length === 0 ? (
          <HairlineTableEmpty
            icon={<Terminal className="size-4" />}
            title="No matching logs"
            description="No events in the current buffer match your active level or search filters."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setLevelFilter("all");
                  setSearch("");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <div className="max-h-[60vh] overflow-y-auto rounded-xl border border-border bg-panel">
            <HairlineTable className="border-0 rounded-none">
              <HairlineTableHeader className="sticky top-0 z-10 bg-surface-subtle backdrop-blur-sm">
                <tr>
                  <HairlineTableHead className="w-24">Time</HairlineTableHead>
                  <HairlineTableHead className="w-24">Level</HairlineTableHead>
                  <HairlineTableHead className="w-36">Service</HairlineTableHead>
                  <HairlineTableHead className="w-28">Env</HairlineTableHead>
                  <HairlineTableHead>Message</HairlineTableHead>
                </tr>
              </HairlineTableHeader>
              <HairlineTableBody>
                {filteredLogs.map((entry) => {
                  const isSelected = selected?.id === entry.id;
                  return (
                    <HairlineTableRow
                      key={entry.id}
                      onClick={() => {
                        setSelected(entry);
                        setInspectorTab("formatted");
                      }}
                      className={
                        isSelected
                          ? "cursor-pointer bg-surface-elevated"
                          : "cursor-pointer"
                      }
                    >
                      <HairlineTableCell className="tabular font-mono text-[11px] text-muted-foreground">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span>{entry.timeShort}</span>
                          </TooltipTrigger>
                          <TooltipContent>{entry.timeExact}</TooltipContent>
                        </Tooltip>
                      </HairlineTableCell>
                      <HairlineTableCell>
                        <SeverityTag level={entry.severityTag} />
                      </HairlineTableCell>
                      <HairlineTableCell className="font-mono text-xs text-foreground-secondary">
                        <span className="truncate">
                          {entry.service || entry.appName}
                        </span>
                      </HairlineTableCell>
                      <HairlineTableCell className="font-mono text-[11px] text-muted-foreground">
                        {entry.environment}
                      </HairlineTableCell>
                      <HairlineTableCell className="max-w-xl truncate font-mono text-xs text-foreground">
                        {entry.message}
                      </HairlineTableCell>
                    </HairlineTableRow>
                  );
                })}
              </HairlineTableBody>
            </HairlineTable>
          </div>
        )}
      </div>

      {/* Right-Side Log Detail Inspector Drawer */}
      {selected ? (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setSelected(null)}
        >
          <aside
            className="elevated-surface fixed top-2 right-2 bottom-2 flex w-full max-w-[440px] flex-col rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <SeverityTag level={selected.severityTag} />
                <h2 className="text-xs font-semibold text-foreground">
                  Event Inspector
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => void handleCopyJson()}
                >
                  {copiedJson ? (
                    <Check className="text-signal-success" />
                  ) : (
                    <Clipboard />
                  )}
                  {copiedJson ? "Copied" : "Copy JSON"}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Close inspector"
                  onClick={() => setSelected(null)}
                >
                  <X />
                </Button>
              </div>
            </div>

            <div className="border-b border-border px-4 py-2.5">
              <SegmentedControl
                size="sm"
                value={inspectorTab}
                onValueChange={setInspectorTab}
                options={[
                  { value: "formatted", label: "Formatted" },
                  { value: "raw", label: "Raw JSON" },
                ]}
              />
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {inspectorTab === "formatted" ? (
                <>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Message
                    </p>
                    <div className="rounded-lg border border-border bg-surface-subtle p-3 font-mono text-xs leading-5 text-foreground break-words">
                      {selected.message || "—"}
                    </div>
                  </div>

                  <div className="divide-y divide-border-subtle rounded-lg border border-border bg-surface-subtle/50 text-xs">
                    <DetailRow label="Timestamp" value={selected.timeExact} mono />
                    <DetailRow label="App" value={selected.appName} mono />
                    <DetailRow
                      label="Service"
                      value={selected.service ?? "—"}
                      mono
                    />
                    <DetailRow
                      label="Environment"
                      value={selected.environment}
                      mono
                    />
                    <DetailRow
                      label="Importance"
                      value={selected.importance ?? "—"}
                      mono
                    />
                    {selected.subsystem ? (
                      <DetailRow
                        label="Subsystem"
                        value={selected.subsystem}
                        mono
                      />
                    ) : null}
                    {selected.operation ? (
                      <DetailRow
                        label="Operation"
                        value={selected.operation}
                        mono
                      />
                    ) : null}
                    {selected.keyId ? (
                      <DetailRow label="Key ID" value={selected.keyId} mono />
                    ) : null}
                  </div>

                  {selected.track ? (
                    <JsonBlock title="Track" value={selected.track} />
                  ) : null}
                  {selected.security ? (
                    <JsonBlock title="Security" value={selected.security} />
                  ) : null}
                  {selected.metrics ? (
                    <JsonBlock title="Metrics" value={selected.metrics} />
                  ) : null}
                </>
              ) : (
                <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-3 font-mono text-[11px] leading-5 text-foreground-secondary">
                  {JSON.stringify(selected.raw, null, 2)}
                </pre>
              )}
            </div>
          </aside>
        </div>
      ) : null}
    </AppShell>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={
          mono
            ? "tabular truncate font-mono text-foreground"
            : "truncate text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}

function JsonBlock({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium text-muted-foreground">{title}</p>
      <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-3 font-mono text-[11px] leading-5 text-foreground-secondary">
        {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
