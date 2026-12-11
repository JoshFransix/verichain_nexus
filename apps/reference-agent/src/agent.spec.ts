import { agentResponseTypedData, SIGNATURE_HEADER } from '@verichain-nexus/contracts';
import type { AddressInfo } from 'net';
import { verifyTypedData, type Hex } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAgentServer } from './agent';

const CONTRACT = '0x48c6759Fa1D16d00510D99D6930eFF15F10B600F';
const key = generatePrivateKey();
const signer = privateKeyToAccount(key).address;

describe('reference agent', () => {
  const server = createAgentServer({ agentId: 7n, signerKey: key, chainId: 11155111, contractAddress: CONTRACT });
  let url: string;

  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const post = (body: unknown, headers: Record<string, string> = { 'x-verichain-request-id': 'req-123' }) =>
    fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

  it('signs the exact response bytes for this agent, request and prompt', async () => {
    const res = await post({ prompt: 'how to fly a jet' });
    const output = await res.text();
    const signature = res.headers.get(SIGNATURE_HEADER) as Hex;

    expect(res.status).toBe(200);
    expect(JSON.parse(output)).toMatchObject({ wordCount: 5, longestWord: 'how' });

    const typedData = (overrides: { agentId?: bigint; requestId?: string; prompt?: string; response?: string }) =>
      agentResponseTypedData(11155111, CONTRACT, {
        agentId: 7n,
        requestId: 'req-123',
        prompt: 'how to fly a jet',
        response: output,
        ...overrides,
      });

    expect(await verifyTypedData({ ...typedData({}), address: signer, signature })).toBe(true);
    expect(await verifyTypedData({ ...typedData({ response: `${output} ` }), address: signer, signature })).toBe(false);
    expect(await verifyTypedData({ ...typedData({ prompt: 'something else' }), address: signer, signature })).toBe(false);
    expect(await verifyTypedData({ ...typedData({ requestId: 'req-999' }), address: signer, signature })).toBe(false);
    expect(await verifyTypedData({ ...typedData({ agentId: 8n }), address: signer, signature })).toBe(false);
  });

  it('refuses requests without a gateway request id', async () => {
    expect((await post({ prompt: 'hi' }, {})).status).toBe(400);
  });

  it('rejects malformed bodies and other methods', async () => {
    expect((await post({ prompt: 42 })).status).toBe(400);
    expect((await fetch(url)).status).toBe(405);
  });
});
