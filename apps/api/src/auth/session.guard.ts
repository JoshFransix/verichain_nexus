import {
  createParamDecorator,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { SessionDto } from '@verichain-nexus/types';
import type { Request } from 'express';
import { AuthService } from './auth.service';

export const SESSION_COOKIE = 'vc_session';

type AuthenticatedRequest = Request & { session?: SessionDto };

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    const session = typeof token === 'string' ? await this.auth.resolve(token) : null;
    if (!session) throw new UnauthorizedException('Sign in with Ethereum first');
    req.session = session;
    return true;
  }
}

export const CurrentSession = createParamDecorator(
  (_: unknown, context: ExecutionContext): SessionDto =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().session as SessionDto,
);
