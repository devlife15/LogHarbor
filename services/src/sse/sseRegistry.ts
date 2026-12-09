import type { Response } from 'express';

export interface Filters {
  userId: string;
  type?: string;
  env?: string;
  appName?: string;
  search?: string;
}

export interface SSEClient {
  res: Response;
  filters: Filters;
}

const clients = new Set<SSEClient>();

export function addClient(res: Response, filters: Filters): () => void {
  const client: SSEClient = { res, filters };
  clients.add(client);
  return () => {
    clients.delete(client);
  };
}

export function removeClient(res: Response): void {
  for (const client of clients) {
    if (client.res === res) {
      clients.delete(client);
    }
  }
}

export function broadcastLogs(newLogs: any[]): void {
  const CHUNK_SIZE = 50;

  for (const client of clients) {
    const { res, filters } = client;

    if (res.writableEnded || res.destroyed) {
      clients.delete(client);
      continue;
    }

    const searchLower = filters.search?.toLowerCase();

    const matched = [...newLogs].reverse().filter((log) => {
      if (log.userId !== filters.userId) return false;
      if (filters.type && log.type !== filters.type) return false;
      if (filters.env && log.environment !== filters.env) return false;
      if (filters.appName && log.appName !== filters.appName) return false;
      if (
        searchLower &&
        !String(log.message ?? '').toLowerCase().includes(searchLower)
      ) {
        return false;
      }
      return true;
    });

    if (matched.length === 0) continue;

    try {
      for (let i = 0; i < matched.length; i += CHUNK_SIZE) {
        const slice = matched.slice(i, i + CHUNK_SIZE);
        res.write(
          `data: ${JSON.stringify({
            type: 'live',
            logs: slice,
          })}\n\n`,
        );
      }
    } catch {
      clients.delete(client);
    }
  }
}
