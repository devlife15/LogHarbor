import { AckPolicy } from 'nats';
import { getNats } from './index.js';
import { Redis } from 'ioredis';
import { VERSION } from '../configs/index.js';
import { clickhouse } from '../clickhouse/client.js';
import { broadcastLogs } from '../sse/sseRegistry.js';

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  db: Number(process.env.REDIS_DB) || 0,
  maxRetriesPerRequest: 5,
  reconnectOnError: (err) => {
    const targetError = 'READONLY';
    if (err.message.includes(targetError)) return true;
    return false;
  },
  retryStrategy: (times) => {
    if (times > 3) return null;
    return Math.min(times * 200, 2000);
  },
});

let lastBacklogUpdate = 0;

const importanceMap: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function toImportance(input: any): number | null {
  if (typeof input === 'number') return input;
  if (typeof input === 'string') {
    const v = importanceMap[input.toLowerCase()];
    return v ?? null;
  }

  return null;
}

export async function startLogsConsumer() {
  const { nc, jc } = await getNats();
  const js = nc.jetstream();
  const jsm = await nc.jetstreamManager();

  const durable = 'lh-log-worker';
  const subject = 'logs.ingest';
  const streamName = 'LH_LOGS';

  try {
    const existing = await jsm.consumers.info(streamName, durable);
    if (existing.config?.deliver_subject) {
      console.warn(
        `JetStream durable ${durable} is push-based (has deliver_subject). Recreating as pull consumer.`,
      );
      await jsm.consumers.delete(streamName, durable);
      throw new Error('recreate');
    }
  } catch {
    await jsm.consumers.add(streamName, {
      durable_name: durable,
      ack_policy: AckPolicy.Explicit,
      filter_subject: subject,
    });
  }

  const consumer = await js.consumers.get(streamName, durable);
  const messages = await consumer.consume();

  console.log('LH Logs Consumer Started (pull)');

  for await (const msg of messages) {
    try {
      const data = jc.decode(msg.data) as {
        userId?: string;
        keyId?: string;
        logs?: any[];
        serverReceivedAt?: number;
      };

      const { keyId, logs, serverReceivedAt } = data;
      if (!keyId || !Array.isArray(logs) || logs.length === 0) {
        msg.term();
        continue;
      }

      let userId = data.userId;
      if (!userId) {
        const meta = await redis.hgetall(`lh:api_key:${VERSION}:${keyId}`);
        userId = meta.user_id;
      }

      if (!userId) {
        throw new Error(`Unable to resolve userId for keyId=${keyId}`);
      }

      const transformed = logs.map((log: any) => {
        const rawTime =
          log?.timestamps?.event_time ?? log?.timestamps?.eventTime;
        const parsed = rawTime ? new Date(rawTime).getTime() : Number.NaN;
        const ts = Number.isNaN(parsed) ? Date.now() : parsed;
        const timestampSeconds = Math.floor(ts / 1000);

        return {
          keyId,
          userId,
          type: log.type ?? 'info',
          message: typeof log.message === 'string' ? log.message : '',
          service: log.service ?? null,
          appName: log.appName ?? 'default-app',
          environment: log.environment ?? 'development',
          importance: toImportance(log.importance),
          subsystem: log.subsystem ?? null,
          operation: log.operation ?? null,
          track: log.track ? JSON.stringify(log.track) : null,
          security: log.security ? JSON.stringify(log.security) : null,
          metrics: log.metrics ? JSON.stringify(log.metrics) : null,
          timestamp: timestampSeconds,
        };
      });

      await clickhouse.insert({
        table: 'logs.events',
        values: transformed,
        format: 'JSONEachRow',
      });

      if (typeof serverReceivedAt === 'number') {
        const latency = Math.max(0, Date.now() - serverReceivedAt);
        await redis
          .pipeline()
          .lpush('ingest:latency', latency)
          .ltrim('ingest:latency', 0, 59)
          .exec();
      }

      // todo: usage accumulate later to be filled

      broadcastLogs(transformed);

      msg.ack();

      if (Date.now() - lastBacklogUpdate > 1000) {
        lastBacklogUpdate = Date.now();

        const info = await jsm.consumers.info(streamName, durable);

        const backlog =
          (info as any)?.num_pending ??
          (info as any)?.num_ack_pending ??
          (info as any)?.numAckPending ??
          0;

        await redis.set('ingest:backlog', backlog);
      }
    } catch (error) {
      console.error('consumer error', error);
      msg.nak(2000);
    }
  }
}
