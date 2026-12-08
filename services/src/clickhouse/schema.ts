import { createClient } from '@clickhouse/client';
import { clickhouse } from './client.js';

export const createLogsTable = async () => {
  // Connect to `default` first so CREATE DATABASE works even on a brand-new instance
  const bootstrapClient = createClient({
    url: process.env.CLICKHOUSE_URL || 'http://localhost:8123',
    username: process.env.CLICKHOUSE_USER || 'default',
    password: process.env.CLICKHOUSE_PASSWORD || '',
    database: 'default',
  });

  try {
    await bootstrapClient.command({
      query: 'CREATE DATABASE IF NOT EXISTS logs',
    });
  } finally {
    await bootstrapClient.close();
  }

  await clickhouse.command({
    query: `CREATE TABLE IF NOT EXISTS logs.events (
      keyId String,
      userId String,
      type LowCardinality(String),
      message String,
      appName LowCardinality(String),
      environment LowCardinality(String),
      importance Nullable(Int32),
      subsystem Nullable(String),
      service Nullable(String),
      operation Nullable(String),
      track Nullable(String),
      security Nullable(String),
      metrics Nullable(String),
      timestamp DateTime DEFAULT now(),
      ingested_at DateTime DEFAULT now()
    )
    ENGINE = MergeTree()
    PARTITION BY toYYYYMM(timestamp)
    ORDER BY (userId, timestamp, keyId)
    TTL timestamp + INTERVAL 30 DAY DELETE
    SETTINGS index_granularity = 8192`,
  });
};
