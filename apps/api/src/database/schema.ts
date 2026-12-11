import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const agents = pgTable(
  'agents',
  {
    id: bigint('id', { mode: 'number' }).primaryKey(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    endpoint: text('endpoint').notNull(),
    capabilities: text('capabilities').array().notNull(),
    owner: text('owner').notNull(),
    signer: text('signer'),
    isActive: boolean('is_active').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    syncedAtBlock: bigint('synced_at_block', { mode: 'number' }).notNull(),
  },
  (table) => [
    index('agents_owner_idx').on(table.owner),
    index('agents_active_id_idx').on(table.isActive, table.id),
    index('agents_capabilities_idx').using('gin', table.capabilities),
  ],
);

export const agentEventType = pgEnum('agent_event_type', [
  'registered',
  'updated',
  'deactivated',
  'signer_updated',
]);

export const agentEvents = pgTable(
  'agent_events',
  {
    transactionHash: text('transaction_hash').notNull(),
    logIndex: integer('log_index').notNull(),
    blockNumber: bigint('block_number', { mode: 'number' }).notNull(),
    blockHash: text('block_hash').notNull(),
    agentId: bigint('agent_id', { mode: 'number' }).notNull(),
    type: agentEventType('type').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.transactionHash, table.logIndex] }),
    index('agent_events_agent_idx').on(table.agentId, table.blockNumber),
    index('agent_events_block_idx').on(table.blockNumber),
  ],
);

export const authNonces = pgTable('auth_nonces', {
  nonce: text('nonce').primaryKey(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    address: text('address').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('sessions_expires_idx').on(table.expiresAt)],
);

export const invocationStatus = pgEnum('invocation_status', [
  'success',
  'http_error',
  'timeout',
  'network_error',
  'response_too_large',
  'blocked_destination',
]);

export const verificationStatus = pgEnum('verification_status', ['verified', 'invalid', 'missing', 'no_signer']);

export const invocations = pgTable(
  'invocations',
  {
    id: uuid('id').primaryKey(),
    agentId: bigint('agent_id', { mode: 'number' }).notNull(),
    caller: text('caller').notNull(),
    status: invocationStatus('status').notNull(),
    httpStatus: integer('http_status'),
    verification: verificationStatus('verification'),
    latencyMs: integer('latency_ms').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('invocations_agent_created_idx').on(table.agentId, table.createdAt)],
);

export const rateLimitBuckets = pgTable(
  'rate_limit_buckets',
  {
    key: text('key').notNull(),
    windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
    count: integer('count').notNull(),
  },
  (table) => [primaryKey({ columns: [table.key, table.windowStart] })],
);

export const indexerCursors = pgTable('indexer_cursors', {
  contractAddress: text('contract_address').primaryKey(),
  blockNumber: bigint('block_number', { mode: 'number' }).notNull(),
  blockHash: text('block_hash'),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});
