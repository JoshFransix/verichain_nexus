import { Global, Module, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { getAddress } from 'viem';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE, schema, type Database } from '../database/database';
import { createTestDatabase } from '../testing/test-database';
import { AgentsModule } from './agents.module';

const ALICE = '0x00000000000000000000000000000000000000a1';
const BOB = '0x00000000000000000000000000000000000000b2';

describe('AgentsController', () => {
  let app: INestApplication;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const testDb = await createTestDatabase();
    close = testDb.close;
    await seed(testDb.db);

    @Global()
    @Module({ providers: [{ provide: DATABASE, useValue: testDb.db }], exports: [DATABASE] })
    class TestDatabaseModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [TestDatabaseModule, AgentsModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);

  it('lists active agents newest first', async () => {
    const res = await get('/api/agents').expect(200);
    expect(res.body.items.map((agent: { id: number }) => agent.id)).toEqual([3, 1, 0]);
    expect(res.body.nextCursor).toBeNull();
    expect(res.body.items[0]).toMatchObject({
      name: 'Vision Bot',
      owner: getAddress(BOB),
      createdAt: '2024-01-04T00:00:00.000Z',
    });
  });

  it('paginates with a cursor', async () => {
    const first = await get('/api/agents?limit=2').expect(200);
    expect(first.body.items.map((agent: { id: number }) => agent.id)).toEqual([3, 1]);
    expect(first.body.nextCursor).toBe('1');

    const second = await get(`/api/agents?limit=2&cursor=${first.body.nextCursor}`).expect(200);
    expect(second.body.items.map((agent: { id: number }) => agent.id)).toEqual([0]);
    expect(second.body.nextCursor).toBeNull();
  });

  it('searches name, description and capabilities case-insensitively', async () => {
    const byName = await get('/api/agents?q=vision').expect(200);
    expect(byName.body.items.map((agent: { id: number }) => agent.id)).toEqual([3]);

    const byCapability = await get('/api/agents?q=SUMMAR').expect(200);
    expect(byCapability.body.items.map((agent: { id: number }) => agent.id)).toEqual([1]);
  });

  it('treats LIKE wildcards in the search term literally', async () => {
    const res = await get('/api/agents?q=%25').expect(200);
    expect(res.body.items).toEqual([]);
  });

  it('filters by owner, capability and status', async () => {
    const byOwner = await get(`/api/agents?owner=${BOB.toUpperCase().replace('0X', '0x')}`).expect(200);
    expect(byOwner.body.items.map((agent: { id: number }) => agent.id)).toEqual([3]);

    const byCapability = await get('/api/agents?capability=chat').expect(200);
    expect(byCapability.body.items.map((agent: { id: number }) => agent.id)).toEqual([1, 0]);

    const all = await get('/api/agents?status=all').expect(200);
    expect(all.body.items.map((agent: { id: number }) => agent.id)).toEqual([3, 2, 1, 0]);

    const inactive = await get('/api/agents?status=inactive').expect(200);
    expect(inactive.body.items.map((agent: { id: number }) => agent.id)).toEqual([2]);
  });

  it('rejects invalid query parameters', async () => {
    const res = await get('/api/agents?limit=500&owner=nope').expect(400);
    expect(res.body.issues.map((issue: { path: string }) => issue.path).sort()).toEqual(['limit', 'owner']);
  });

  it('returns an agent with its event history', async () => {
    const res = await get('/api/agents/1').expect(200);
    expect(res.body).toMatchObject({ id: 1, name: 'Summarizer' });
    expect(res.body.events).toEqual([
      { type: 'registered', blockNumber: 10, transactionHash: '0xaa', logIndex: 0 },
      { type: 'updated', blockNumber: 12, transactionHash: '0xbb', logIndex: 3 },
    ]);
  });

  it('returns 404 for unknown agents and 400 for malformed ids', async () => {
    await get('/api/agents/999').expect(404);
    await get('/api/agents/abc').expect(400);
  });
});

async function seed(db: Database) {
  const base = { endpoint: 'https://example.com', syncedAtBlock: 20 };
  await db.insert(schema.agents).values([
    { ...base, id: 0, name: 'Chat Bot', description: 'Talks', capabilities: ['chat'], owner: ALICE, isActive: true, createdAt: new Date('2024-01-01') },
    { ...base, id: 1, name: 'Summarizer', description: 'Condenses text', capabilities: ['chat', 'summarization'], owner: ALICE, isActive: true, createdAt: new Date('2024-01-02') },
    { ...base, id: 2, name: 'Retired', description: 'Gone', capabilities: ['chat'], owner: ALICE, isActive: false, createdAt: new Date('2024-01-03') },
    { ...base, id: 3, name: 'Vision Bot', description: 'Sees things', capabilities: ['vision'], owner: BOB, isActive: true, createdAt: new Date('2024-01-04') },
  ]);
  await db.insert(schema.agentEvents).values([
    { transactionHash: '0xbb', logIndex: 3, blockNumber: 12, blockHash: '0x12', agentId: 1, type: 'updated' },
    { transactionHash: '0xaa', logIndex: 0, blockNumber: 10, blockHash: '0x10', agentId: 1, type: 'registered' },
  ]);
}
