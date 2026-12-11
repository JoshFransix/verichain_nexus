import { Module } from '@nestjs/common';
import { sepolia } from 'viem/chains';
import { AuthModule } from '../auth/auth.module';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { RateLimitModule } from '../rate-limit/rate-limit.module';
import { AgentGateway } from './agent-gateway';
import { INVOCATION_LIMITS, InvocationsController, type InvocationLimits } from './invocations.controller';
import { InvocationsService, RESPONSE_DOMAIN, type ResponseDomain } from './invocations.service';

@Module({
  imports: [AuthModule, RateLimitModule],
  controllers: [InvocationsController],
  providers: [
    InvocationsService,
    {
      provide: RESPONSE_DOMAIN,
      inject: [ENV],
      useFactory: (env: Env): ResponseDomain => ({
        chainId: sepolia.id,
        contractAddress: env.CONTRACT_ADDRESS as `0x${string}`,
      }),
    },
    {
      provide: AgentGateway,
      inject: [ENV],
      useFactory: (env: Env) =>
        new AgentGateway({
          timeoutMs: env.GATEWAY_TIMEOUT_MS,
          maxResponseBytes: env.GATEWAY_MAX_RESPONSE_BYTES,
          allowPrivateNetworks: env.GATEWAY_ALLOW_PRIVATE_NETWORKS,
        }),
    },
    {
      provide: INVOCATION_LIMITS,
      inject: [ENV],
      useFactory: (env: Env): InvocationLimits => ({
        perCaller: env.GATEWAY_RATE_LIMIT_PER_CALLER,
        perAgent: env.GATEWAY_RATE_LIMIT_PER_AGENT,
        windowSeconds: env.GATEWAY_RATE_WINDOW_SECONDS,
      }),
    },
  ],
})
export class GatewayModule {}
