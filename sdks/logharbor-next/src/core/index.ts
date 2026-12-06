import type { LoggerConfig, LogPayload, LogType } from "../types";
import { OMLTransport, type OMLTransportOptions } from "../utils";

export function createLogger(config: LoggerConfig | OMLTransportOptions) {
  const transport = new OMLTransport(config);

  const defaultEnv =
    typeof process !== "undefined" && process.env?.NODE_ENV
      ? process.env.NODE_ENV
      : "development";

  const send = (payload: LogPayload): void => {
    const {
      type = "info",
      message,
      importance,
      subsystem,
      operation,
      service,
      track,
      security,
      metrics,
      timestamps,
      ingested_at,
      appName,
      environment,
    } = payload;

    const finalPayload: LogPayload = {
      type,
      message,
      importance,
      subsystem,
      operation,
      service,
      track,
      security,
      metrics,
      timestamps,
      ingested_at,
      appName: appName || config.appName || "default-app",
      environment: environment || config.environment || defaultEnv,
    };

    transport.send(finalPayload);
  };

  const createTypeMethod =
    (type: LogType) => (payload: Omit<LogPayload, "type">) =>
      send({ ...payload, type });

  return {
    send,
    info: createTypeMethod("info"),
    error: createTypeMethod("error"),
    warning: createTypeMethod("warning"),
    audit: createTypeMethod("audit"),
    metric: createTypeMethod("metric"),
    debug: createTypeMethod("debug"),
    success: createTypeMethod("success"),
    flush: () => transport.flush(),
    shutdown: () => transport.shutdown(),
    // get: (filters?: Record<string, any>) => {
    //   transport.get(filters);
    // },
    // stream: (filters?: Record<string, any>) => {
    //   transport.stream(filters);
    // },
  };
}
