import type { Importance, LogType, Subsystem } from ".";
import { LogMetrics } from "./metrics";
import { LogSecurity } from "./security";
import { LogTrack } from "./track";

export interface LogTimestamps {
  event_time: string;
  ingest_time?: string;
}

export interface LogMessage {
  type: LogType;
  message: string;
  importance: Importance;
  subsystem: Subsystem;
  operation?: string;
  track: LogTrack;
  security: LogSecurity;
  metrics: LogMetrics;
  timestamps: LogTimestamps;
}
