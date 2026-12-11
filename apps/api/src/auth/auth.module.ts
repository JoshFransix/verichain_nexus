import { Module } from '@nestjs/common';
import type { CookieOptions } from 'express';
import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { AuthController, COOKIE_OPTIONS } from './auth.controller';
import { AUTH_OPTIONS, AuthService, SIGNATURE_VERIFIER, type AuthOptions, type SignatureVerifier } from './auth.service';
import { SessionGuard } from './session.guard';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionGuard,
    {
      provide: AUTH_OPTIONS,
      inject: [ENV],
      useFactory: (env: Env): AuthOptions => ({
        domains: env.CORS_ORIGINS.map((origin) => new URL(origin).host),
        chainId: sepolia.id,
        sessionTtlMs: env.SESSION_TTL_HOURS * 60 * 60 * 1000,
      }),
    },
    {
      provide: COOKIE_OPTIONS,
      inject: [ENV],
      useFactory: (env: Env): CookieOptions => ({
        httpOnly: true,
        secure: env.COOKIE_SECURE,
        sameSite: env.COOKIE_SECURE ? 'none' : 'lax',
        path: '/',
      }),
    },
    {
      provide: SIGNATURE_VERIFIER,
      inject: [ENV],
      useFactory: (env: Env): SignatureVerifier => {
        const client = createPublicClient({ chain: sepolia, transport: http(env.RPC_URL) });
        return (args) => client.verifyMessage(args);
      },
    },
  ],
  exports: [AuthService, SessionGuard],
})
export class AuthModule {}
