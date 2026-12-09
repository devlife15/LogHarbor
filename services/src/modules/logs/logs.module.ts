import { Module } from '@nestjs/common';
import { LogsController } from './logs.controller.js';
import { LogsService } from './logs.service.js';
import { ApiKeyAuthGuard } from '../../guards/api-key-auth.guard.js';
import { ClerkAuthGuard } from '../../guards/clerk-auth.guard.js';
import { LogsReadAuthGuard } from '../../guards/logs-read-auth.guard.js';

@Module({
  controllers: [LogsController],
  providers: [LogsService, ApiKeyAuthGuard, ClerkAuthGuard, LogsReadAuthGuard],
})
export class LogsModule {}
