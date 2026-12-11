import { ConflictException, Inject, Injectable, NotFoundException, type OnApplicationShutdown } from '@nestjs/common';
import type { AgentStatsDto, InvocationResultDto } from '@verichain-nexus/types';
import { randomUUID } from 'crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { DATABASE, schema, type Database } from '../database/database';
import { AgentGateway } from './agent-gateway';

export const STATS_WINDOW_HOURS = 24;

@Injectable()
export class InvocationsService implements OnApplicationShutdown {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly gateway: AgentGateway,
  ) {}

  async onApplicationShutdown() {
    await this.gateway.close();
  }

  async invoke(agentId: number, caller: string, prompt: string): Promise<InvocationResultDto> {
    const [agent] = await this.db
      .select({ endpoint: schema.agents.endpoint, isActive: schema.agents.isActive })
      .from(schema.agents)
      .where(eq(schema.agents.id, agentId));
    if (!agent) throw new NotFoundException(`Agent ${agentId} has not been indexed`);
    if (!agent.isActive) throw new ConflictException(`Agent ${agentId} is inactive`);

    const requestId = randomUUID();
    const result = await this.gateway.call(
      agent.endpoint,
      { prompt },
      { 'x-verichain-request-id': requestId, 'x-verichain-caller': caller },
    );

    await this.db.insert(schema.invocations).values({
      id: requestId,
      agentId,
      caller: caller.toLowerCase(),
      status: result.status,
      httpStatus: result.httpStatus,
      latencyMs: result.latencyMs,
    });

    return { requestId, ...result };
  }

  async stats(agentId: number): Promise<AgentStatsDto> {
    const { invocations } = schema;
    const since = new Date(Date.now() - STATS_WINDOW_HOURS * 60 * 60 * 1000);
    const success = sql`${invocations.status} = 'success'`;

    const [row] = await this.db
      .select({
        total: sql<number>`count(*)::int`,
        successes: sql<number>`(count(*) filter (where ${success}))::int`,
        p50: sql<number | null>`percentile_cont(0.5) within group (order by ${invocations.latencyMs}) filter (where ${success})`,
        p95: sql<number | null>`percentile_cont(0.95) within group (order by ${invocations.latencyMs}) filter (where ${success})`,
      })
      .from(invocations)
      .where(and(eq(invocations.agentId, agentId), gt(invocations.createdAt, since)));

    return {
      windowHours: STATS_WINDOW_HOURS,
      total: row.total,
      successRate: row.total > 0 ? row.successes / row.total : null,
      p50LatencyMs: row.p50 === null ? null : Math.round(Number(row.p50)),
      p95LatencyMs: row.p95 === null ? null : Math.round(Number(row.p95)),
    };
  }
}
