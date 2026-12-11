import { Global, Module } from '@nestjs/common';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { REGISTRY_CHAIN } from './registry-chain';
import { ViemRegistryChain } from './viem-registry-chain';

@Global()
@Module({
  providers: [
    {
      provide: REGISTRY_CHAIN,
      inject: [ENV],
      useFactory: (env: Env) =>
        new ViemRegistryChain(env.RPC_URL, env.CONTRACT_ADDRESS as `0x${string}`),
    },
  ],
  exports: [REGISTRY_CHAIN],
})
export class ChainModule {}
