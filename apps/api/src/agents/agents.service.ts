import { Inject, Injectable } from '@nestjs/common';
import type { AgentDetailDto, AgentDto, AgentEventDto, Page } from '@verichain-nexus/types';
import { and, arrayContains, asc, desc, eq, ilike, lt, or, sql, type SQL } from 'drizzle-orm';
import { getAddress } from 'viem';
import { DATABASE, schema, type Database } from '../database/database';
import type { ListAgentsQuery } from './agents.query';

type AgentRow = typeof schema.agents.$inferSelect;

@Injectable()
export class AgentsService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async list(query: ListAgentsQuery): Promise<Page<AgentDto>> {
    const { agents } = schema;
    const filters: (SQL | undefined)[] = [];

    if (query.status !== 'all') filters.push(eq(agents.isActive, query.status === 'active'));
    if (query.owner) filters.push(eq(agents.owner, query.owner));
    if (query.capability) filters.push(arrayContains(agents.capabilities, [query.capability]));
    if (query.cursor !== undefined) filters.push(lt(agents.id, query.cursor));
    if (query.q) {
      const pattern = `%${escapeLike(query.q)}%`;
      filters.push(
        or(
          ilike(agents.name, pattern),
          ilike(agents.description, pattern),
          sql`array_to_string(${agents.capabilities}, ' ') ilike ${pattern}`,
        ),
      );
    }

    const rows = await this.db
      .select()
      .from(agents)
      .where(and(...filters))
      .orderBy(desc(agents.id))
      .limit(query.limit + 1);

    const hasMore = rows.length > query.limit;
    const items = rows.slice(0, query.limit).map(toAgentDto);
    return { items, nextCursor: hasMore ? String(items[items.length - 1].id) : null };
  }

  async findById(id: number): Promise<AgentDetailDto | null> {
    const [row] = await this.db.select().from(schema.agents).where(eq(schema.agents.id, id));
    if (!row) return null;

    const events = await this.db
      .select()
      .from(schema.agentEvents)
      .where(eq(schema.agentEvents.agentId, id))
      .orderBy(asc(schema.agentEvents.blockNumber), asc(schema.agentEvents.logIndex));

    return {
      ...toAgentDto(row),
      events: events.map(
        (event): AgentEventDto => ({
          type: event.type,
          blockNumber: event.blockNumber,
          transactionHash: event.transactionHash as `0x${string}`,
          logIndex: event.logIndex,
        }),
      ),
    };
  }
}

function toAgentDto(row: AgentRow): AgentDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    endpoint: row.endpoint,
    capabilities: row.capabilities,
    owner: getAddress(row.owner),
    signer: row.signer ? getAddress(row.signer) : null,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
