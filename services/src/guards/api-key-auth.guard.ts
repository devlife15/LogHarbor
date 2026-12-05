import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { DRIZZLE_DB, type DrizzleDB } from '../db/database.module.js';
import { REDIS_CLIENT } from '../infra/redis.module.js';
import { LRU_CACHE, type ApiKeyLRUCache } from '../infra/cache.module.js';
import { Redis } from 'ioredis';
import { extractKeyId } from '../utils/apiKeyVerifier.js';
import { digest } from '../utils/keyDigest.js';
import {
  LAST_USED_DEBOUNCE_SEC,
  LAST_USED_HASH,
  LRU_SOFT_TTL_MS,
  REDIS_HARD_TTL,
  REDIS_INVALID_TTL,
  VERSION,
} from '../configs/index.js';
import argon2 from 'argon2';

/**
 * Data-plane guard for SDK / application ingestion endpoints.
 * Strictly requires an `x-api-key` header and verifies via:
 * L1 in-memory LRU -> L2 Redis (HMAC digest) -> L3 PostgreSQL (Argon2id).
 */
@Injectable()
export class ApiKeyAuthGuard implements CanActivate {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: DrizzleDB,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(LRU_CACHE) private readonly localCache: ApiKeyLRUCache,
  ) {}

  private async trackApiKeyLastUsed(keyId: string) {
    const lockKey = `lh:api_key:last_used_lock:${VERSION}:${keyId}`;

    const ok = await this.redis.set(
      lockKey,
      '1',
      'EX',
      LAST_USED_DEBOUNCE_SEC,
      'NX',
    );

    if (!ok) return;

    await this.redis.hset(LAST_USED_HASH, keyId, Date.now().toString());
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const rawApiKey = request.headers['x-api-key'];
    const apiKey = Array.isArray(rawApiKey) ? rawApiKey[0] : rawApiKey;

    if (!apiKey) {
      throw new UnauthorizedException('Missing API key');
    }

    const keyId = extractKeyId(apiKey);
    if (!keyId) {
      throw new UnauthorizedException('Invalid API Key');
    }

    const d = digest(apiKey);
    const lruKey = `${VERSION}:${keyId}`;
    const now = Date.now();

    try {
      // Tier 1: L1 In-Memory LRU (~0.01ms)
      const c = this.localCache.get(lruKey);
      if (c && c.expiresAt > now && c.apiKeyDigest === d) {
        request.user = {
          id: c.userId,
          keyId,
        };

        void this.trackApiKeyLastUsed(keyId);
        return true;
      }

      // Tier 2a: Digest-scoped negative cache (prevents keyId lockout DoS)
      const rInvalidKey = `lh:api_key:invalid:${VERSION}:${keyId}:${d}`;
      if (await this.redis.exists(rInvalidKey)) {
        throw new UnauthorizedException('Unauthorized');
      }

      // Tier 2b: L2 Redis positive cache (~1ms)
      const rKeyDigest = `lh:api_key:${VERSION}:${keyId}`;
      const rDigest = await this.redis.hgetall(rKeyDigest);

      if (rDigest?.apiKeyDigest && rDigest.apiKeyDigest !== d) {
        throw new UnauthorizedException('Unauthorized');
      }

      if (rDigest?.user_id) {
        this.localCache.set(lruKey, {
          userId: rDigest.user_id,
          apiKeyDigest: d,
          expiresAt: now + LRU_SOFT_TTL_MS,
        });

        request.user = {
          id: rDigest.user_id,
          keyId,
        };

        void this.trackApiKeyLastUsed(keyId);
        return true;
      }

      // Tier 3: L3 PostgreSQL + Argon2id verification (cold path)
      const record = await this.db.query.api_key.findFirst({
        where: {
          id: keyId,
          revoked_at: { isNull: true },
        },
        columns: {
          value: true,
          user_id: true,
          revoked_at: true,
        },
      });

      if (!record) {
        await this.redis.set(rInvalidKey, '1', 'EX', REDIS_INVALID_TTL);
        throw new UnauthorizedException('Unauthorized');
      }

      const isValid = await argon2.verify(record.value, apiKey);

      if (!isValid) {
        await this.redis.set(rInvalidKey, '1', 'EX', REDIS_INVALID_TTL);
        throw new UnauthorizedException('Unauthorized');
      }

      await this.redis.hset(rKeyDigest, {
        user_id: record.user_id,
        apiKeyDigest: d,
      });

      await this.redis.expire(rKeyDigest, REDIS_HARD_TTL);

      this.localCache.set(lruKey, {
        userId: record.user_id,
        apiKeyDigest: d,
        expiresAt: now + LRU_SOFT_TTL_MS,
      });

      request.user = {
        id: record.user_id,
        keyId,
      };

      void this.trackApiKeyLastUsed(keyId);
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      console.error(error);
      throw new UnauthorizedException('Unauthorized');
    }
  }
}
