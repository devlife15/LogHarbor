export { createLogger } from "./core/index";

export { OMLTransport } from "./utils/index";
export type { OMLTransportOptions } from "./utils/index";

export type {
  AuthStatus,
  Importance,
  LogLevel,
  LogPayload,
  LogType,
  LoggerConfig,
  Subsystem,
  UserRole,
} from "./types/index";

export type { LogMessage, LogTimestamps } from "./types/log";
export type { LogMetrics } from "./types/metrics";
export type { LogSecurity } from "./types/security";
export type { LogTrack } from "./types/track";
