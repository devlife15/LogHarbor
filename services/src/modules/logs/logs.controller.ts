import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { LogsService } from './logs.service.js';
import { ApiKeyAuthGuard } from '../../guards/api-key-auth.guard.js';

@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Post('send')
  @UseGuards(ApiKeyAuthGuard)
  async sendLogs(@Req() req: any, @Body() body: any) {
    return this.logsService.sendLogs(body, req.user.id, req.user.keyId);
  }
}
