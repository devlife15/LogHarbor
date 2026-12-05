import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { verifyToken } from '@clerk/backend';

/**
 * Control-plane guard for authenticated dashboard users.
 * Strictly requires a valid Clerk Bearer JWT and rejects API keys.
 */
@Injectable()
export class ClerkAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    const [scheme, token] =
      typeof authHeader === 'string' ? authHeader.split(' ') : [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing authorization token');
    }

    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) {
      throw new UnauthorizedException('Authentication is not configured');
    }

    try {
      const verifiedToken = await verifyToken(token, { secretKey });

      if (!verifiedToken.sub) {
        throw new UnauthorizedException('Invalid authorization token');
      }

      request.user = {
        id: verifiedToken.sub,
        ...verifiedToken,
      };
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired authorization token');
    }
  }
}
