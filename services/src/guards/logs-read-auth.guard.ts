import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ApiKeyAuthGuard } from './api-key-auth.guard.js';
import { ClerkAuthGuard } from './clerk-auth.guard.js';

/**
 * Guard for log read & SSE stream endpoints (`GET /logs`, `GET /logs/stream`).
 * Allows either SDK API keys (`x-api-key`) or authenticated dashboard sessions
 * (Clerk Bearer JWT, including `?token=` fallback for native browser EventSource).
 * Control-plane routes like `/api-keys` remain strictly ClerkAuthGuard-only.
 */
@Injectable()
export class LogsReadAuthGuard implements CanActivate {
  constructor(
    private readonly apiKeyAuthGuard: ApiKeyAuthGuard,
    private readonly clerkAuthGuard: ClerkAuthGuard,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    if (request.headers['x-api-key']) {
      return this.apiKeyAuthGuard.canActivate(context);
    }

    // Support native browser EventSource passing Clerk JWT via ?token=...
    if (!request.headers.authorization && typeof request.query?.token === 'string') {
      request.headers.authorization = `Bearer ${request.query.token}`;
    }

    return this.clerkAuthGuard.canActivate(context);
  }
}
