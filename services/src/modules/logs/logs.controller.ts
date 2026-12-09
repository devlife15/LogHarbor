import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { LogsService } from './logs.service.js';
import { ApiKeyAuthGuard } from '../../guards/api-key-auth.guard.js';
import { LogsReadAuthGuard } from '../../guards/logs-read-auth.guard.js';
import type { Response } from 'express';

@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get()
  @UseGuards(LogsReadAuthGuard)
  async getLogs(@Req() req: any) {
    return this.logsService.getLogs(req);
  }

  @Post('send')
  @UseGuards(ApiKeyAuthGuard)
  async sendLogs(@Req() req: any, @Body() body: any) {
    return this.logsService.sendLogs(body, req.user.id, req.user.keyId);
  }

  @Get('stream')
  @UseGuards(LogsReadAuthGuard)
  async startSSE(@Req() req: any, @Res() res: Response) {
    return this.logsService.startSSE(req, res);
  }
}
