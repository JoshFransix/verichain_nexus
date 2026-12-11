import { ConflictException, Inject, Injectable, NotFoundException, type OnApplicationShutdown } from '@nestjs/common';
import { agentResponseTypedData } from '@verichain-nexus/contracts';
import type { AgentStatsDto, InvocationResultDto, VerificationStatus } from '@verichain-nexus/types';
import { randomUUID } from 'crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { isHex, verifyTypedData, type Address } from 'viem';
import { DATABASE, schema, type Database } from '../database/database';
import { AgentGateway } from './agent-gateway';

export const STATS_WINDOW_HOURS = 24;

export interface ResponseDomain {
  chainId: number;
  contractAddress: Address;
}

export const RESPONSE_DOMAIN = Symbol('RESPONSE_DOMAIN');

@Injectable()
export class InvocationsService implements OnApplicationShutdown {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly gateway: AgentGateway,
    @Inject(RESPONSE_DOMAIN) private readonly domain: ResponseDomain,
  ) {}

  async onApplicationShutdown() {
    await this.gateway.close();
  }

  async invoke(agentId: number, caller: string, prompt: string): Promise<InvocationResultDto> {
    const [agent] = await this.db
      .select({ endpoint: schema.agents.endpoint, isActive: schema.agents.isActive, signer: schema.agents.signer })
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

    const signature = result.signature && isHex(result.signature) ? result.signature : null;
    const verification =
      result.status === 'success'
        ? await this.verify({
            agentId,
            requestId,
            prompt,
            output: result.output ?? '',
            signer: agent.signer,
            signature: result.signature,
          })
        : null;

    await this.db.insert(schema.invocations).values({
      id: requestId,
      agentId,
      caller: caller.toLowerCase(),
      status: result.status,
      httpStatus: result.httpStatus,
      latencyMs: result.latencyMs,
      verification,
    });

    return { requestId, ...result, signature, verification };
  }

  async stats(agentId: number): Promise<AgentStatsDto> {
    const { invocations } = schema;
    const since = new Date(Date.now() - STATS_WINDOW_HOURS * 60 * 60 * 1000);
    const success = sql`${invocations.status} = 'success'`;

    const [row] = await this.db
      .select({
        total: sql<number>`count(*)::int`,
        successes: sql<number>`(count(*) filter (where ${success}))::int`,
        verified: sql<number>`(count(*) filter (where ${invocations.verification} = 'verified'))::int`,
        p50: sql<number | null>`percentile_cont(0.5) within group (order by ${invocations.latencyMs}) filter (where ${success})`,
        p95: sql<number | null>`percentile_cont(0.95) within group (order by ${invocations.latencyMs}) filter (where ${success})`,
      })
      .from(invocations)
      .where(and(eq(invocations.agentId, agentId), gt(invocations.createdAt, since)));

    return {
      windowHours: STATS_WINDOW_HOURS,
      total: row.total,
      successRate: row.total > 0 ? row.successes / row.total : null,
      verifiedRate: row.successes > 0 ? row.verified / row.successes : null,
      p50LatencyMs: row.p50 === null ? null : Math.round(Number(row.p50)),
      p95LatencyMs: row.p95 === null ? null : Math.round(Number(row.p95)),
    };
  }

  private async verify(args: {
    agentId: number;
    requestId: string;
    prompt: string;
    output: string;
    signer: string | null;
    signature: string | null;
  }): Promise<VerificationStatus> {
    if (!args.signer) return 'no_signer';
    if (!args.signature) return 'missing';
    if (!isHex(args.signature)) return 'invalid';

    const typedData = agentResponseTypedData(this.domain.chainId, this.domain.contractAddress, {
      agentId: args.agentId,
      requestId: args.requestId,
      prompt: args.prompt,
      response: args.output,
    });
    const valid = await verifyTypedData({
      ...typedData,
      address: args.signer as Address,
      signature: args.signature,
    }).catch(() => false);
    return valid ? 'verified' : 'invalid';
  }
}
