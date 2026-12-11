import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, eq, lt, sql } from 'drizzle-orm';
import { DATABASE, schema, type Database } from '../database/database';

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class RateLimitExceededException extends HttpException {
  constructor(readonly retryAfterSeconds: number) {
    super(
      { statusCode: HttpStatus.TOO_MANY_REQUESTS, message: 'Rate limit exceeded', retryAfterSeconds },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

@Injectable()
export class RateLimiterService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async consume(key: string, limit: number, windowSeconds: number, now = Date.now()): Promise<RateLimitDecision> {
    const windowMs = windowSeconds * 1000;
    const windowStart = new Date(Math.floor(now / windowMs) * windowMs);
    const { rateLimitBuckets: buckets } = schema;

    const [bucket] = await this.db
      .insert(buckets)
      .values({ key, windowStart, count: 1 })
      .onConflictDoUpdate({
        target: [buckets.key, buckets.windowStart],
        set: { count: sql`${buckets.count} + 1` },
      })
      .returning({ count: buckets.count });

    if (bucket.count === 1) {
      await this.db.delete(buckets).where(and(eq(buckets.key, key), lt(buckets.windowStart, windowStart)));
    }

    return {
      allowed: bucket.count <= limit,
      remaining: Math.max(0, limit - bucket.count),
      retryAfterSeconds: Math.ceil((windowStart.getTime() + windowMs - now) / 1000),
    };
  }

  async enforce(key: string, limit: number, windowSeconds: number) {
    const decision = await this.consume(key, limit, windowSeconds);
    if (!decision.allowed) throw new RateLimitExceededException(decision.retryAfterSeconds);
    return decision;
  }
}
