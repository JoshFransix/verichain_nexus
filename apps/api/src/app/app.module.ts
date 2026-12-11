import { Module } from '@nestjs/common';
import { AgentsModule } from '../agents/agents.module';
import { ChainModule } from '../chain/chain.module';
import { ConfigModule } from '../config/config.module';
import { DatabaseModule } from '../database/database.module';
import { HealthModule } from '../health/health.module';
import { IndexerModule } from '../indexer/indexer.module';

@Module({
  imports: [ConfigModule, DatabaseModule, ChainModule, IndexerModule, AgentsModule, HealthModule],
})
export class AppModule {}
