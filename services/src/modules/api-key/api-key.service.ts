import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DRIZZLE_DB, type DrizzleDB } from '../../db/database.module.js';
import { REDIS_CLIENT } from '../../infra/redis.module.js';
import { LRU_CACHE, type ApiKeyLRUCache } from '../../infra/cache.module.js';
import { Redis } from 'ioredis';
import { api_key } from '../../db/schema.js';
import { and, count, eq, isNull } from 'drizzle-orm';
import { randomBytes } from 'crypto';
import argon2 from 'argon2';
import { LAST_USED_HASH, VERSION } from '../../configs/index.js';

@Injectable()
export class APIKeyService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: DrizzleDB,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(LRU_CACHE) private readonly localCache: ApiKeyLRUCache,
  ) {}

  private generateKey(): { plaintextKey: string; keyId: string } {
    const keyId = crypto.randomUUID().replace(/-/g, '');
    const secret = randomBytes(32).toString('base64url');
    const plaintextKey = `LH_${keyId}_${secret}`;
    return { plaintextKey, keyId };
  }

  async createApiKey(userId: string) {
    const [result] = await this.db
      .select({ count: count() })
      .from(api_key)
      .where(and(eq(api_key.user_id, userId), isNull(api_key.revoked_at)));

    if (result.count >= 5) {
      throw new BadRequestException(
        "You've reached the max limit of 5 API Keys. Please contact support for more.",
      );
    }

    //LH_uuid_secretkey

    const { plaintextKey, keyId } = this.generateKey();

    const hash = await argon2.hash(plaintextKey, {
      type: argon2.argon2id,
      timeCost: 3,
      memoryCost: 1 << 16,
      parallelism: 1,
    });

    const prefix = plaintextKey.substring(0, 18) + '...';

    await this.db.insert(api_key).values({
      id: keyId,
      user_id: userId,
      value: hash,
      prefix: prefix,
    });

    return {
      key: plaintextKey,
    };
  }

  async listApiKeys(userId: string) {
    return this.db
      .select({
        id: api_key.id,
        prefix: api_key.prefix,
        created_at: api_key.created_at,
        last_used_at: api_key.last_used_at,
        revoked_at: api_key.revoked_at,
      })
      .from(api_key)
      .where(and(eq(api_key.user_id, userId)));
  }

  //! .where(and(eq(api_key.user_id, userId)));

  async deleteApiKey(userId: string, keyId: string) {
    await this.db
      .update(api_key)
      .set({
        revoked_at: new Date(),
      })
      .where(and(eq(api_key.id, keyId), eq(api_key.user_id, userId)));

    const normalizedKey = keyId.replace(/-/g, '');
    await this.redis.del(`lh:api_key:${VERSION}:${normalizedKey}`);

    this.localCache.delete(`${VERSION}:${normalizedKey}`);
  }

  async regenerateApiKey(userId: string, keyId: string) {
    const { plaintextKey, keyId: newKeyId } = this.generateKey();

    const hash = await argon2.hash(plaintextKey, {
      type: argon2.argon2id,
      timeCost: 3,
      memoryCost: 1 << 16,
      parallelism: 1,
    });

    const prefix = plaintextKey.substring(0, 18) + '...';

    await this.db
      .update(api_key)
      .set({
        value: hash,
        prefix: prefix,
        id: newKeyId,
        created_at: new Date(),
        last_used_at: new Date(),
      })
      .where(and(eq(api_key.id, keyId), eq(api_key.user_id, userId)));

    const normalizedKey = keyId.replace(/-/g, '');
    await this.redis.del(`lh:api_key:${VERSION}:${normalizedKey}`);

    this.localCache.delete(`${VERSION}:${normalizedKey}`);

    return { key: plaintextKey };
  }

  async getApiKeyLastUsed(userId: string, keyId: string) {
    const record = await this.db.query.api_key.findFirst({
      where: {
        id: keyId,
        user_id: userId,
      },
      columns: {
        last_used_at: true,
      },
    });

    if (!record) {
      throw new NotFoundException('API key not found');
    }

    const normalizedKey = keyId.replace(/-/g, '');
    const redisValue = await this.redis.hget(LAST_USED_HASH, normalizedKey);

    if (redisValue) {
      return { last_used_at: new Date(Number(redisValue)) };
    }

    return {
      last_used_at: record.last_used_at ?? null,
    };
  }
}
