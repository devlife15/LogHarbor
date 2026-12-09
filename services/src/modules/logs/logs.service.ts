import { BadRequestException, Injectable } from '@nestjs/common';
import { publishLogBatch } from '../../nats/producer.js';
import type { Response } from 'express';
import { clickhouse } from '../../clickhouse/client.js';
import { addClient } from '../../sse/sseRegistry.js';
import { LRUCache } from 'lru-cache';
import { MAX_LIMIT } from '../../configs/index.js';

const queryCooldown = new LRUCache<string, number>({ max: 50_000 });
const resultCache = new LRUCache<
  string,
  { rows: any[]; totalCount: number; ts: number }
>({ max: 20_000 });

interface ParsedFilters {
  limit?: number;
  type?: string;
  env?: string;
  appName?: string;
  search?: string;
  range?: string;
  from?: string;
  to?: string;
}

@Injectable()
export class LogsService {
  constructor() {}

  async sendLogs(body: any, userId: string, keyId: string) {
    if (!Array.isArray(body?.logs) || body.logs.length === 0) {
      throw new BadRequestException('logs must be a non-empty array');
    }

    const serverReceivedAt = Date.now();
    await publishLogBatch(userId, keyId, body.logs, serverReceivedAt);
    return {
      message: 'OK',
    };
  }

  async startSSE(req: any, res: Response) {
    const userId = req.user.id;

    let limit = Number(req.query.limit) || MAX_LIMIT;
    if (limit > MAX_LIMIT) limit = MAX_LIMIT;
    if (limit < 1) limit = 1;

    const type = req.query.type ? String(req.query.type) : undefined;
    const env = req.query.env ? String(req.query.env) : undefined;
    const appName = req.query.appName ? String(req.query.appName) : undefined;
    const search = req.query.search ? String(req.query.search) : undefined;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const conditions = [`userId = {userId:String}`];
    if (type) conditions.push(`type = {type:String}`);
    if (env) conditions.push(`environment = {env:String}`);
    if (appName) conditions.push(`appName = {appName:String}`);
    if (search) conditions.push(`message ILIKE {search:String}`);

    const query = `
      SELECT *
      FROM logs.events
      WHERE ${conditions.join(' AND ')}
      ORDER BY timestamp DESC
      LIMIT {limit:UInt32}
    `;

    const rs = await clickhouse.query({
      query,
      format: 'JSONEachRow',
      query_params: {
        userId,
        type,
        env,
        appName,
        search: search ? `%${search}%` : undefined,
        limit,
      },
    });

    const initialRows = (await rs.json()) as any[];

    res.write(
      `data: ${JSON.stringify({
        type: 'initial',
        logs: initialRows.reverse(),
      })}\n\n`,
    );

    const unsubscribe = addClient(res, { userId, type, env, appName, search });

    const heartbeat = setInterval(() => {
      if (res.writableEnded || res.destroyed) {
        clearInterval(heartbeat);
        unsubscribe();
        return;
      }
      res.write(': ping\n\n');
    }, 25_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
      if (!res.writableEnded) {
        res.end();
      }
    });
  }

  private parseFilters(queryObj: any): ParsedFilters {
    const filters: ParsedFilters = {};

    const raw = queryObj?.query as string | undefined;

    if (raw) {
      // Example: "type:error env:development appName:storefront"
      const parts = raw.split(/[&,\s]+/);
      for (const p of parts) {
        const colonIdx = p.indexOf(':');
        if (colonIdx === -1) continue;

        const key = p.slice(0, colonIdx).trim();
        const val = p.slice(colonIdx + 1).trim();
        if (!key || !val) continue;

        if (key === 'type') filters.type = val;
        else if (key === 'env' || key === 'environment') filters.env = val;
        else if (key === 'app' || key === 'appName') filters.appName = val;
        else if (key === 'search') filters.search = val;
        else if (key === 'range') filters.range = val;
        else if (key === 'limit') filters.limit = Number(val);
      }
    }

    if (queryObj?.type) filters.type = String(queryObj.type);
    if (queryObj?.env) filters.env = String(queryObj.env);
    if (queryObj?.appName) filters.appName = String(queryObj.appName);
    if (queryObj?.search) filters.search = String(queryObj.search);
    if (queryObj?.range) filters.range = String(queryObj.range);
    if (queryObj?.from) filters.from = String(queryObj.from);
    if (queryObj?.to) filters.to = String(queryObj.to);
    if (queryObj?.limit) filters.limit = Number(queryObj.limit);

    return filters;
  }

  private buildCacheKey(userId: string, filters: Record<string, any>): string {
    return `${userId}:${JSON.stringify(filters)}`;
  }

  private isCoolingDown(userId: string): boolean {
    const now = Date.now();
    const last = queryCooldown.get(userId);
    if (last && now - last < 2000) return true;
    queryCooldown.set(userId, now);
    return false;
  }

  async getLogs(req: any) {
    const userId = req.user.id;
    const parsed = this.parseFilters(req.query);

    let limit =
      typeof parsed.limit === 'number' && !Number.isNaN(parsed.limit)
        ? parsed.limit
        : 100;
    if (limit > MAX_LIMIT) limit = MAX_LIMIT;
    if (limit < 1) limit = 1;

    let timestampFrom: number | undefined;
    let timestampTo: number | undefined;

    if (parsed.range) {
      const match = parsed.range.match(/^(\d+)([smhd])$/);

      if (match) {
        const value = Number(match[1]);
        const unit = match[2] as 's' | 'm' | 'h' | 'd';
        const nowSec = Math.floor(Date.now() / 1000);

        const multipliers: Record<'s' | 'm' | 'h' | 'd', number> = {
          s: 1,
          m: 60,
          h: 3600,
          d: 86400,
        };

        const seconds = value * multipliers[unit];
        timestampFrom = nowSec - seconds;
        timestampTo = nowSec;
      }
    }

    if (parsed.from) {
      const f = Number(parsed.from);
      if (!Number.isNaN(f)) {
        timestampFrom = f > 2e12 ? Math.floor(f / 1000) : f;
      }
    }

    if (parsed.to) {
      const t = Number(parsed.to);
      if (!Number.isNaN(t)) {
        timestampTo = t > 2e12 ? Math.floor(t / 1000) : t;
      }
    }

    if (!timestampFrom || !timestampTo) {
      const nowSec = Math.floor(Date.now() / 1000);
      timestampTo = nowSec;
      timestampFrom = nowSec - 20 * 86400;
    }

    const { type, env, appName, search } = parsed;

    const filters = {
      limit,
      type,
      env,
      appName,
      search,
      range: parsed.range,
      from: parsed.from,
      to: parsed.to,
    };

    const cachedKey = this.buildCacheKey(userId, filters);
    const cached = resultCache.get(cachedKey);

    if (this.isCoolingDown(userId) && cached) {
      return {
        fallback: true,
        cached: true,
        count: cached.rows.length,
        totalCount: cached.totalCount,
        from: timestampFrom,
        to: timestampTo,
        logs: cached.rows,
      };
    }

    if (cached && Date.now() - cached.ts < 1000) {
      return {
        cached: true,
        count: cached.rows.length,
        totalCount: cached.totalCount,
        from: timestampFrom,
        to: timestampTo,
        logs: cached.rows,
      };
    }

    const where = [`userId = {userId:String}`];

    if (timestampFrom) where.push(`timestamp >= {from:UInt32}`);
    if (timestampTo) where.push(`timestamp <= {to:UInt32}`);
    if (type) where.push(`type = {type:String}`);
    if (env) where.push(`environment = {env:String}`);
    if (appName) where.push(`appName = {appName:String}`);
    if (search) where.push(`message ILIKE {search:String}`);

    const queryLogs = `
      SELECT *
      FROM logs.events
      WHERE ${where.join(' AND ')}
      ORDER BY timestamp DESC
      LIMIT {limit:UInt32}
    `;

    const nowSec = Math.floor(Date.now() / 1000);
    const from24h = nowSec - 24 * 60 * 60;
    const to24h = nowSec;

    const where24h = [
      `userId = {userId:String}`,
      `timestamp >= {from24h:UInt32}`,
      `timestamp <= {to24h:UInt32}`,
    ];

    const queryCount = `
      SELECT count() AS total
      FROM logs.events
      WHERE ${where24h.join(' AND ')}
    `;

    const [rsLogs, rsCount] = await Promise.all([
      clickhouse.query({
        query: queryLogs,
        format: 'JSONEachRow',
        query_params: {
          userId,
          type,
          env,
          appName,
          search: search ? `%${search}%` : undefined,
          from: timestampFrom,
          to: timestampTo,
          limit,
        },
      }),
      clickhouse.query({
        query: queryCount,
        format: 'JSONEachRow',
        query_params: {
          userId,
          from24h,
          to24h,
        },
      }),
    ]);

    const rows = (await rsLogs.json()) as any[];
    const countRows = (await rsCount.json()) as Array<{ total?: string | number }>;
    const totalCount = Number(countRows[0]?.total ?? 0);

    resultCache.set(cachedKey, {
      rows,
      totalCount,
      ts: Date.now(),
    });

    return {
      count: rows.length,
      totalCount,
      from: timestampFrom,
      to: timestampTo,
      logs: rows,
    };
  }
}
