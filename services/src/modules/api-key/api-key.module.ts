import { Module } from '@nestjs/common';
import { ApiKeyController } from './api-key.controller.js';
import { APIKeyService } from './api-key.service.js';

@Module({
  controllers: [ApiKeyController],
  providers: [APIKeyService],
})
export class APIKeyModule {}
