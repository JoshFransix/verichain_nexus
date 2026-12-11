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

export const agentEventType = pgEnum('agent_event_type', ['registered', 'updated', 'deactivated']);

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

export const indexerCursors = pgTable('indexer_cursors', {
  contractAddress: text('contract_address').primaryKey(),
  blockNumber: bigint('block_number', { mode: 'number' }).notNull(),
  blockHash: text('block_hash'),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});
