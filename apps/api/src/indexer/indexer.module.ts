import { Module } from '@nestjs/common';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { INDEXER_OPTIONS, IndexerService, type IndexerOptions } from './indexer.service';

@Module({
  providers: [
    {
      provide: INDEXER_OPTIONS,
      inject: [ENV],
      useFactory: (env: Env): IndexerOptions => ({
        enabled: env.INDEXER_ENABLED,
        contractAddress: env.CONTRACT_ADDRESS,
        startBlock: Number(env.START_BLOCK),
        confirmations: env.INDEXER_CONFIRMATIONS,
        batchSize: env.INDEXER_BATCH_SIZE,
        pollIntervalMs: env.INDEXER_POLL_INTERVAL_MS,
        reorgDepth: env.INDEXER_REORG_DEPTH,
      }),
    },
    IndexerService,
  ],
  exports: [IndexerService],
})
export class IndexerModule {}
