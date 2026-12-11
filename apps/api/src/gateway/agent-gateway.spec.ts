import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestAgent, type TestAgentServer } from '../testing/http-agent';
import { AgentGateway } from './agent-gateway';

describe('AgentGateway', () => {
  let agent: TestAgentServer;
  const gateway = new AgentGateway({ timeoutMs: 300, maxResponseBytes: 1024, allowPrivateNetworks: true });
  const strictGateway = new AgentGateway({ timeoutMs: 300, maxResponseBytes: 1024, allowPrivateNetworks: false });

  beforeAll(async () => {
    agent = await startTestAgent((req, res) => {
      switch (req.url) {
        case '/ok':
          res.writeHead(200, { 'content-type': 'application/json' }).end('{"answer":42}');
          break;
        case '/fail':
          res.writeHead(500).end('model crashed');
          break;
        case '/slow':
          setTimeout(() => res.writeHead(200).end('late'), 1000);
          break;
        case '/huge':
          res.writeHead(200).end('x'.repeat(5000));
          break;
        case '/redirect':
          res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data' }).end();
          break;
        default:
          res.writeHead(404).end();
      }
    });
  });

  afterAll(async () => {
    await Promise.all([agent.close(), gateway.close(), strictGateway.close()]);
  });

  it('forwards the prompt and returns the body', async () => {
    const result = await gateway.call(`${agent.url}/ok`, { prompt: 'hi' }, { 'x-verichain-request-id': 'req-1' });

    expect(result).toMatchObject({ status: 'success', httpStatus: 200, output: '{"answer":42}', error: null });
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
    const forwarded = agent.requests.at(-1);
    expect(JSON.parse(forwarded?.body ?? '')).toEqual({ prompt: 'hi' });
    expect(forwarded?.headers['x-verichain-request-id']).toBe('req-1');
    expect(forwarded?.headers['user-agent']).toBe('VeriChain-Gateway/1.0');
  });

  it('reports non-2xx responses without passing the body through as output', async () => {
    const result = await gateway.call(`${agent.url}/fail`, {}, {});
    expect(result).toMatchObject({ status: 'http_error', httpStatus: 500, output: null, error: 'model crashed' });
  });

  it('times out slow agents', async () => {
    const result = await gateway.call(`${agent.url}/slow`, {}, {});
    expect(result.status).toBe('timeout');
    expect(result.latencyMs).toBeLessThan(900);
  });

  it('stops reading oversized responses', async () => {
    const result = await gateway.call(`${agent.url}/huge`, {}, {});
    expect(result.status).toBe('response_too_large');
  });

  it('does not follow redirects', async () => {
    const result = await gateway.call(`${agent.url}/redirect`, {}, {});
    expect(result.status).toBe('network_error');
  });

  it('rejects non-http schemes and malformed URLs', async () => {
    expect((await gateway.call('ftp://example.com/x', {}, {})).status).toBe('blocked_destination');
    expect((await gateway.call('not a url', {}, {})).status).toBe('blocked_destination');
  });

  it('blocks private IP literals when private networks are not allowed', async () => {
    const result = await strictGateway.call(`${agent.url}/ok`, {}, {});
    expect(result.status).toBe('blocked_destination');
  });

  it('blocks hostnames that resolve to private addresses at connect time', async () => {
    const result = await strictGateway.call(`http://localhost:${agent.port}/ok`, { strict: true }, {});
    expect(result.status).toBe('blocked_destination');
    expect(agent.requests.some((r) => r.body.includes('strict'))).toBe(false);
  });
});
