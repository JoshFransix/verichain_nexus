import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { SessionDto } from '@verichain-nexus/types';
import type { CookieOptions, Request, Response } from 'express';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AuthService } from './auth.service';
import { CurrentSession, SESSION_COOKIE, SessionGuard } from './session.guard';

export const COOKIE_OPTIONS = Symbol('COOKIE_OPTIONS');

const signInSchema = z.object({
  message: z.string().min(1).max(4000),
  signature: z.string().regex(/^0x[0-9a-fA-F]+$/, 'must be a hex signature'),
});

type SignInBody = z.infer<typeof signInSchema>;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(COOKIE_OPTIONS) private readonly cookieOptions: CookieOptions,
  ) {}

  @Get('nonce')
  async nonce() {
    return { nonce: await this.auth.createNonce() };
  }

  @Post('verify')
  @HttpCode(200)
  async verify(
    @Body(new ZodValidationPipe(signInSchema)) body: SignInBody,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionDto> {
    const { token, ...session } = await this.auth.signIn(body.message, body.signature as `0x${string}`);
    res.cookie(SESSION_COOKIE, token, { ...this.cookieOptions, expires: new Date(session.expiresAt) });
    return session;
  }

  @Get('session')
  @UseGuards(SessionGuard)
  session(@CurrentSession() session: SessionDto): SessionDto {
    return session;
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token === 'string') await this.auth.revoke(token);
    res.clearCookie(SESSION_COOKIE, this.cookieOptions);
  }
}
