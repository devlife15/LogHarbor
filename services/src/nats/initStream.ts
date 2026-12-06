import { RetentionPolicy, StorageType } from 'nats';
import { getNats } from './index.js';

const STREAM_NAME = 'LH_LOGS';

export async function initNatsStream() {
  const { nc } = await getNats();

  const jsm = await nc.jetstreamManager();

  try {
    await jsm.streams.info(STREAM_NAME);
    console.log(`JetStream stream ${STREAM_NAME} already exists`);
  } catch {
    await jsm.streams.add({
      name: STREAM_NAME,
      subjects: ['logs.ingest'],
      retention: RetentionPolicy.Workqueue,
      storage: StorageType.File,
      max_age: 0,
      max_msgs: -1,
    });

    console.log(`JetStream stream ${STREAM_NAME} initialized`);
  }
}
