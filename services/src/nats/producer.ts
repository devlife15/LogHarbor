import { getNats } from './index.js';

export async function publishLogBatch(
  userId: string,
  keyId: string,
  logs: any[],
  serverReceivedAt: number,
) {
  const { nc, jc } = await getNats();
  const js = nc.jetstream();

  await js.publish(
    'logs.ingest',
    jc.encode({
      userId,
      keyId,
      serverReceivedAt,
      timestamp: Date.now(),
      logs,
    }),
  );
}
