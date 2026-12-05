import { Global, Module } from '@nestjs/common';
import { LRUCache } from 'lru-cache';
import { type CachedKey, LRU_SOFT_TTL_MS } from '../configs/index.js';

export const LRU_CACHE = 'LRU_CACHE';

export type ApiKeyLRUCache = LRUCache<string, CachedKey>;

@Global()
@Module({
  providers: [
    {
      provide: LRU_CACHE,
      useFactory: () => {
        return new LRUCache<string, CachedKey>({
          max: 100_000,
          ttl: LRU_SOFT_TTL_MS,
          updateAgeOnGet: true,
          updateAgeOnHas: false,
          allowStale: false,
        });
      },
    },
  ],
  exports: [LRU_CACHE],
})
export class CacheModule {}
