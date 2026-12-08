import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { APIKeyModule } from './modules/api-key/api-key.module.js';
import { DatabaseModule } from './db/database.module.js';
import { CacheModule } from './infra/cache.module.js';
import { RedisModule } from './infra/redis.module.js';
import { LogsModule } from './modules/logs/logs.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    APIKeyModule,
    DatabaseModule,
    CacheModule,
    RedisModule,
    LogsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
