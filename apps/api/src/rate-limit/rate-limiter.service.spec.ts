import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { schema, type Database } from '../database/database';
import { createTestDatabase } from '../testing/test-database';
import { RateLimiterService } from './rate-limiter.service';

describe('RateLimiterService', () => {
  let db: Database;
  let close: () => Promise<void>;
  let limiter: RateLimiterService;
  const windowStart = Date.UTC(2026, 0, 1, 12, 0, 0);

  beforeEach(async () => {
    ({ db, close } = await createTestDatabase());
    limiter = new RateLimiterService(db);
  });

  afterEach(async () => {
    await close();
  });

  it('allows up to the limit within a window', async () => {
    const decisions = [];
    for (let i = 0; i < 4; i++) decisions.push(await limiter.consume('k', 3, 60, windowStart + 1000));

    expect(decisions.map((d) => d.allowed)).toEqual([true, true, true, false]);
    expect(decisions.map((d) => d.remaining)).toEqual([2, 1, 0, 0]);
    expect(decisions[3].retryAfterSeconds).toBe(59);
  });

  it('starts fresh in the next window and drops old buckets', async () => {
    for (let i = 0; i < 3; i++) await limiter.consume('k', 3, 60, windowStart);
    const next = await limiter.consume('k', 3, 60, windowStart + 60_000);

    expect(next.allowed).toBe(true);
    expect(await db.select().from(schema.rateLimitBuckets)).toHaveLength(1);
  });

  it('keeps keys independent', async () => {
    await limiter.consume('a', 1, 60, windowStart);
    expect((await limiter.consume('a', 1, 60, windowStart)).allowed).toBe(false);
    expect((await limiter.consume('b', 1, 60, windowStart)).allowed).toBe(true);
  });
});
