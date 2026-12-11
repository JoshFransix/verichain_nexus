import { Global, Module, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { verifyMessage } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { sepolia } from 'viem/chains';
import { createSiweMessage } from 'viem/siwe';
import { agentResponseTypedData, SIGNATURE_HEADER } from '@verichain-nexus/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SIGNATURE_VERIFIER } from '../auth/auth.service';
import { ENV } from '../config/config.module';
import { loadEnv } from '../config/env';
import { DATABASE, schema, type Database } from '../database/database';
import { startTestAgent, type TestAgentServer } from '../testing/http-agent';
import { createTestDatabase } from '../testing/test-database';
import { AuthModule } from '../auth/auth.module';
import { GatewayModule } from './gateway.module';

const WEB_ORIGIN = 'http://localhost:3000';
const CONTRACT = '0x48c6759Fa1D16d00510D99D6930eFF15F10B600F';
const signerKey = generatePrivateKey();
const imposterKey = generatePrivateKey();
const signerAddress = privateKeyToAccount(signerKey).address;

describe('Invocation gateway over HTTP', () => {
  let app: INestApplication;
  let db: Database;
  let closeDb: () => Promise<void>;
  let agentServer: TestAgentServer;
  const account = privateKeyToAccount(generatePrivateKey());

  beforeAll(async () => {
    agentServer = await startTestAgent((req, res, body) => {
      const output = `echo from ${req.url}`;
      const requestId = String(req.headers['x-verichain-request-id']);
      const { prompt } = JSON.parse(body) as { prompt: string };
      const signing = { '/signed': { agentId: 3, key: signerKey }, '/forged': { agentId: 4, key: imposterKey } }[
        req.url ?? ''
      ];

      const respond = (signature?: string) =>
        res
          .writeHead(200, { 'content-type': 'text/plain', ...(signature ? { [SIGNATURE_HEADER]: signature } : {}) })
          .end(output);

      if (signing) {
        const typedData = agentResponseTypedData(sepolia.id, CONTRACT, {
          agentId: signing.agentId,
          requestId,
          prompt,
          response: output,
        });
        privateKeyToAccount(signing.key).signTypedData(typedData).then(respond);
      } else {
        respond();
      }
    });
    ({ db, close: closeDb } = await createTestDatabase());

    const env = loadEnv({
      DATABASE_URL: 'postgres://unused/db',
      RPC_URL: 'http://unused.example',
      CONTRACT_ADDRESS: CONTRACT,
      START_BLOCK: '0',
      CORS_ORIGINS: WEB_ORIGIN,
      GATEWAY_ALLOW_PRIVATE_NETWORKS: 'true',
      GATEWAY_RATE_LIMIT_PER_CALLER: '3',
    });

    @Global()
    @Module({
      providers: [
        { provide: ENV, useValue: env },
        { provide: DATABASE, useValue: db },
      ],
      exports: [ENV, DATABASE],
    })
    class TestInfraModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [TestInfraModule, AuthModule, GatewayModule],
    })
      .overrideProvider(SIGNATURE_VERIFIER)
      .useValue(verifyMessage)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await agentServer.close();
    await closeDb();
  });

  beforeEach(async () => {
    await db.delete(schema.rateLimitBuckets);
    await db.delete(schema.invocations);
    await db.delete(schema.agents);
    await db.insert(schema.agents).values([
      agentRow(1, true, `${agentServer.url}/agent-1`),
      agentRow(2, false, `${agentServer.url}/agent-2`),
      agentRow(3, true, `${agentServer.url}/signed`, signerAddress),
      agentRow(4, true, `${agentServer.url}/forged`, signerAddress),
      agentRow(5, true, `${agentServer.url}/unsigned`, signerAddress),
    ]);
  });

  const http = () => request(app.getHttpServer());

  async function signIn(overrides: Partial<Parameters<typeof createSiweMessage>[0]> = {}) {
    const { body } = await http().get('/api/auth/nonce').expect(200);
    const message = createSiweMessage({
      address: account.address,
      chainId: sepolia.id,
      domain: 'localhost:3000',
      uri: WEB_ORIGIN,
      nonce: body.nonce,
      version: '1',
      ...overrides,
    });
    const signature = await account.signMessage({ message });
    return { message, signature, res: await http().post('/api/auth/verify').send({ message, signature }) };
  }

  async function sessionCookie() {
    const { res } = await signIn();
    expect(res.status).toBe(200);
    const cookie = res.headers['set-cookie'] as unknown as string[];
    return cookie[0].split(';')[0];
  }

  it('signs in with a SIWE message and sets an httpOnly session cookie', async () => {
    const { res } = await signIn();

    expect(res.status).toBe(200);
    expect(res.body.address).toBe(account.address);
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0];
    expect(cookie).toMatch(/^vc_session=/);
    expect(cookie).toMatch(/HttpOnly/);

    const session = await http().get('/api/auth/session').set('Cookie', cookie.split(';')[0]).expect(200);
    expect(session.body.address).toBe(account.address);
  });

  it('rejects a replayed nonce', async () => {
    const { message, signature, res } = await signIn();
    expect(res.status).toBe(200);

    const replay = await http().post('/api/auth/verify').send({ message, signature });
    expect(replay.status).toBe(401);
    expect(replay.body.message).toMatch(/Nonce/);
  });

  it('rejects messages for another domain or chain, and forged signatures', async () => {
    expect((await signIn({ domain: 'evil.example' })).res.status).toBe(401);
    expect((await signIn({ chainId: 1 })).res.status).toBe(401);

    const { body } = await http().get('/api/auth/nonce');
    const message = createSiweMessage({
      address: account.address,
      chainId: sepolia.id,
      domain: 'localhost:3000',
      uri: WEB_ORIGIN,
      nonce: body.nonce,
      version: '1',
    });
    const imposter = privateKeyToAccount(generatePrivateKey());
    const forged = await http()
      .post('/api/auth/verify')
      .send({ message, signature: await imposter.signMessage({ message }) });
    expect(forged.status).toBe(401);
  });

  it('requires a session to invoke', async () => {
    await http().post('/api/agents/1/invoke').send({ prompt: 'hello' }).expect(401);
  });

  it('invokes an active agent through the gateway and records the call', async () => {
    const cookie = await sessionCookie();
    const res = await http().post('/api/agents/1/invoke').set('Cookie', cookie).send({ prompt: 'hello' }).expect(200);

    expect(res.body).toMatchObject({
      status: 'success',
      httpStatus: 200,
      output: 'echo from /agent-1',
      error: null,
      verification: 'no_signer',
    });
    expect(res.body.requestId).toMatch(/^[0-9a-f-]{36}$/);

    const forwarded = agentServer.requests.at(-1);
    expect(forwarded?.headers['x-verichain-caller']).toBe(account.address);
    expect(forwarded?.headers['x-verichain-request-id']).toBe(res.body.requestId);

    const stats = await http().get('/api/agents/1/stats').expect(200);
    expect(stats.body).toMatchObject({ windowHours: 24, total: 1, successRate: 1 });
    expect(stats.body.p50LatencyMs).toEqual(expect.any(Number));
  });

  it('verifies responses signed by the registered signer', async () => {
    const cookie = await sessionCookie();
    const res = await http().post('/api/agents/3/invoke').set('Cookie', cookie).send({ prompt: 'sign this' }).expect(200);

    expect(res.body.verification).toBe('verified');
    expect(res.body.signature).toMatch(/^0x[0-9a-f]{130}$/);

    const stats = await http().get('/api/agents/3/stats').expect(200);
    expect(stats.body.verifiedRate).toBe(1);
  });

  it('flags signatures from any other key as invalid', async () => {
    const cookie = await sessionCookie();
    const res = await http().post('/api/agents/4/invoke').set('Cookie', cookie).send({ prompt: 'sign this' }).expect(200);
    expect(res.body.verification).toBe('invalid');
  });

  it('flags a missing signature when the agent has a registered signer', async () => {
    const cookie = await sessionCookie();
    const res = await http().post('/api/agents/5/invoke').set('Cookie', cookie).send({ prompt: 'sign this' }).expect(200);
    expect(res.body).toMatchObject({ verification: 'missing', signature: null });
  });

  it('refuses inactive and unknown agents', async () => {
    const cookie = await sessionCookie();
    await http().post('/api/agents/2/invoke').set('Cookie', cookie).send({ prompt: 'hi' }).expect(409);
    await http().post('/api/agents/99/invoke').set('Cookie', cookie).send({ prompt: 'hi' }).expect(404);
  });

  it('validates the prompt', async () => {
    const cookie = await sessionCookie();
    await http().post('/api/agents/1/invoke').set('Cookie', cookie).send({ prompt: '   ' }).expect(400);
    await http().post('/api/agents/1/invoke').set('Cookie', cookie).send({ prompt: 'x'.repeat(4001) }).expect(400);
  });

  it('rate limits each caller and sends Retry-After', async () => {
    const cookie = await sessionCookie();
    for (let i = 0; i < 3; i++) {
      await http().post('/api/agents/1/invoke').set('Cookie', cookie).send({ prompt: `call ${i}` }).expect(200);
    }
    const limited = await http().post('/api/agents/1/invoke').set('Cookie', cookie).send({ prompt: 'one more' });

    expect(limited.status).toBe(429);
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
    expect(limited.body.retryAfterSeconds).toEqual(expect.any(Number));
  });

  it('logs out by revoking the session', async () => {
    const cookie = await sessionCookie();
    await http().post('/api/auth/logout').set('Cookie', cookie).expect(204);
    await http().get('/api/auth/session').set('Cookie', cookie).expect(401);
  });

  it('reports empty stats for an agent with no calls', async () => {
    const stats = await http().get('/api/agents/2/stats').expect(200);
    expect(stats.body).toEqual({
      windowHours: 24,
      total: 0,
      successRate: null,
      verifiedRate: null,
      p50LatencyMs: null,
      p95LatencyMs: null,
    });
  });
});

function agentRow(id: number, isActive: boolean, endpoint: string, signer: string | null = null) {
  return {
    id,
    name: `Agent ${id}`,
    description: 'test',
    endpoint,
    capabilities: ['chat'],
    owner: '0x00000000000000000000000000000000000000a1',
    signer: signer?.toLowerCase() ?? null,
    isActive,
    createdAt: new Date('2026-01-01'),
    syncedAtBlock: 1,
  };
}
