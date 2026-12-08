import { BadRequestException, Injectable } from '@nestjs/common';
import { publishLogBatch } from '../../nats/producer.js';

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
}
