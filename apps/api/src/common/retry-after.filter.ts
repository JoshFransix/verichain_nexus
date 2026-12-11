import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { RateLimitExceededException } from '../rate-limit/rate-limiter.service';

@Catch(RateLimitExceededException)
export class RetryAfterFilter implements ExceptionFilter<RateLimitExceededException> {
  catch(exception: RateLimitExceededException, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    res
      .status(exception.getStatus())
      .setHeader('Retry-After', String(exception.retryAfterSeconds))
      .json(exception.getResponse());
  }
}
