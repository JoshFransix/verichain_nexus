import { Controller, Get, HttpStatus, Inject, Res } from '@nestjs/common';
import type { HealthDto } from '@verichain-nexus/types';
import { sql } from 'drizzle-orm';
import type { Response } from 'express';
import { DATABASE, type Database } from '../database/database';
import { IndexerService } from '../indexer/indexer.service';

const MAX_HEALTHY_LAG = 50;

@Controller('health')
export class HealthController {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly indexer: IndexerService,
  ) {}

  @Get()
  async check(@Res({ passthrough: true }) res: Response): Promise<HealthDto> {
    const database = await this.db
      .execute(sql`select 1`)
      .then(() => 'up' as const)
      .catch(() => 'down' as const);

    const indexer =
      database === 'up'
        ? await this.indexer.getStatus()
        : { lastIndexedBlock: null, chainHead: null, lag: null };

    const healthy = database === 'up' && indexer.lag !== null && indexer.lag <= MAX_HEALTHY_LAG;
    if (database === 'down') res.status(HttpStatus.SERVICE_UNAVAILABLE);

    return { status: healthy ? 'ok' : 'degraded', database, indexer };
  }
}
