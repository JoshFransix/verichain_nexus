import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import type { AgentStatsDto, InvocationResultDto, SessionDto } from '@verichain-nexus/types';
import { z } from 'zod';
import { CurrentSession, SessionGuard } from '../auth/session.guard';
import { RetryAfterFilter } from '../common/retry-after.filter';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { RateLimiterService } from '../rate-limit/rate-limiter.service';
import { InvocationsService } from './invocations.service';

export interface InvocationLimits {
  perCaller: number;
  perAgent: number;
  windowSeconds: number;
}

export const INVOCATION_LIMITS = Symbol('INVOCATION_LIMITS');

const invokeSchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
});

@Controller('agents/:id')
@UseFilters(RetryAfterFilter)
export class InvocationsController {
  constructor(
    private readonly invocations: InvocationsService,
    private readonly rateLimiter: RateLimiterService,
    @Inject(INVOCATION_LIMITS) private readonly limits: InvocationLimits,
  ) {}

  @Post('invoke')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async invoke(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(invokeSchema)) body: z.infer<typeof invokeSchema>,
    @CurrentSession() session: SessionDto,
  ): Promise<InvocationResultDto> {
    const { perCaller, perAgent, windowSeconds } = this.limits;
    await this.rateLimiter.enforce(`invoke:caller:${session.address.toLowerCase()}`, perCaller, windowSeconds);
    await this.rateLimiter.enforce(`invoke:agent:${id}`, perAgent, windowSeconds);
    return this.invocations.invoke(id, session.address, body.prompt);
  }

  @Get('stats')
  stats(@Param('id', ParseIntPipe) id: number): Promise<AgentStatsDto> {
    return this.invocations.stats(id);
  }
}
