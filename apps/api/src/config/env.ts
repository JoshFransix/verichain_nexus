import { z } from 'zod';

const flag = (defaultValue: boolean) =>
  z
    .enum(['true', 'false'])
    .default(defaultValue ? 'true' : 'false')
    .transform((value) => value === 'true');

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3333),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((value) => value.split(',').map((origin) => origin.trim())),
  DATABASE_URL: z.string().url(),
  RPC_URL: z.string().url(),
  CONTRACT_ADDRESS: z.string().regex(/^0x[0-9a-fA-F]{40}$/, 'must be a contract address'),
  START_BLOCK: z.coerce.bigint().nonnegative(),
  INDEXER_ENABLED: flag(true),
  INDEXER_CONFIRMATIONS: z.coerce.number().int().nonnegative().default(3),
  INDEXER_BATCH_SIZE: z.coerce.number().int().positive().default(2000),
  INDEXER_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(4000),
  INDEXER_REORG_DEPTH: z.coerce.number().int().positive().default(64),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(24),
  COOKIE_SECURE: flag(false),
  GATEWAY_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
  GATEWAY_MAX_RESPONSE_BYTES: z.coerce.number().int().positive().default(256 * 1024),
  GATEWAY_ALLOW_PRIVATE_NETWORKS: flag(false),
  GATEWAY_RATE_LIMIT_PER_CALLER: z.coerce.number().int().positive().default(20),
  GATEWAY_RATE_LIMIT_PER_AGENT: z.coerce.number().int().positive().default(120),
  GATEWAY_RATE_WINDOW_SECONDS: z.coerce.number().int().positive().default(60),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration:\n${issues.join('\n')}`);
  }
  return result.data;
}
