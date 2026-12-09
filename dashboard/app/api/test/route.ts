import { logger } from "@/lib/logs";
import { NextResponse } from "next/server";

const SAMPLE_EVENTS = [
  () =>
    logger.info({
      message: "GET /api/projects returned 200 in 42ms",
      importance: "low",
      service: "api-gateway",
      subsystem: "network",
      operation: "GET /api/projects",
      metrics: { latency_ms: 42, db_query_count: 2 },
    }),
  () =>
    logger.debug({
      message: "API key verified via L1 LRU cache hit",
      importance: "low",
      service: "auth-service",
      subsystem: "cache",
      operation: "apiKey.verify",
      metrics: { latency_ms: 1, db_query_count: 0 },
    }),
  () =>
    logger.warning({
      message: "Webhook delivery retry scheduled after upstream timeout",
      importance: "high",
      service: "billing-worker",
      subsystem: "queue",
      operation: "webhook.retry",
      track: { user_id: "usr_demo_01", role: "user", geo: "ap-south-1" },
    }),
  () =>
    logger.error({
      message: "PaymentGatewayTimeoutError: capture timed out after 5000ms",
      importance: "critical",
      service: "checkout",
      subsystem: "network",
      operation: "payment.capture",
      track: { user_id: "usr_demo_02", role: "user", ip: "203.0.113.42" },
      metrics: { latency_ms: 5004, db_query_count: 3 },
    }),
  () =>
    logger.success({
      message: "ClickHouse partition merge completed cleanly",
      importance: "low",
      service: "ingest-worker",
      subsystem: "db",
      operation: "clickhouse.flush",
      metrics: { latency_ms: 18, db_query_count: 1 },
    }),
  () =>
    logger.audit({
      message: "Workspace owner revoked stale production API key",
      importance: "high",
      service: "auth-service",
      subsystem: "db",
      operation: "apiKey.revoke",
      track: { user_id: "usr_admin_01", role: "admin" },
      security: {
        auth_status: "success",
        suspicious: false,
        tags: ["key-rotation", "control-plane"],
      },
    }),
  () =>
    logger.metric({
      message: "Ingestion worker batch flush latency sampled at 6.4ms",
      importance: "medium",
      service: "ingest-worker",
      subsystem: "queue",
      operation: "worker.metrics",
      metrics: { latency_ms: 6, db_query_count: 1 },
    }),
];

export async function GET() {
  try {
    for (const emit of SAMPLE_EVENTS) {
      emit();
    }

    await logger.flush();

    return NextResponse.json({
      success: true,
      emitted: SAMPLE_EVENTS.length,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Failed to emit test logs" },
      { status: 500 },
    );
  }
}
