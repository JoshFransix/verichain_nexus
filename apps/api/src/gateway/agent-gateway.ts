import { SIGNATURE_HEADER } from '@verichain-nexus/contracts';
import type { InvocationStatus } from '@verichain-nexus/types';
import { isIP } from 'net';
import { performance } from 'perf_hooks';
import { Agent, fetch } from 'undici';
import { BlockedDestinationError, isPublicAddress, publicOnlyLookup } from './network-guard';

export interface GatewayOptions {
  timeoutMs: number;
  maxResponseBytes: number;
  allowPrivateNetworks: boolean;
}

export interface GatewayResult {
  status: InvocationStatus;
  httpStatus: number | null;
  latencyMs: number;
  output: string | null;
  error: string | null;
  signature: string | null;
}

class ResponseTooLargeError extends Error {}

const MAX_ERROR_BODY_CHARS = 500;
export const GATEWAY_USER_AGENT = 'VeriChain-Gateway/1.0';

export class AgentGateway {
  private readonly dispatcher: Agent;

  constructor(private readonly options: GatewayOptions) {
    this.dispatcher = new Agent({
      connect: options.allowPrivateNetworks ? {} : { lookup: publicOnlyLookup },
    });
  }

  async close() {
    await this.dispatcher.close();
  }

  async call(endpoint: string, body: unknown, headers: Record<string, string>): Promise<GatewayResult> {
    const started = performance.now();
    const result = (status: InvocationStatus, fields: Partial<GatewayResult> = {}): GatewayResult => ({
      status,
      httpStatus: null,
      output: null,
      error: null,
      signature: null,
      ...fields,
      latencyMs: Math.round(performance.now() - started),
    });

    const url = this.parseDestination(endpoint);
    if (typeof url === 'string') return result('blocked_destination', { error: url });

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/plain',
          'user-agent': GATEWAY_USER_AGENT,
          ...headers,
        },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(this.options.timeoutMs),
        dispatcher: this.dispatcher,
      });
      const text = await this.readBody(res.body);

      if (!res.ok) {
        return result('http_error', {
          httpStatus: res.status,
          error: text.slice(0, MAX_ERROR_BODY_CHARS) || `Agent responded with ${res.status}`,
        });
      }
      return result('success', {
        httpStatus: res.status,
        output: text,
        signature: res.headers.get(SIGNATURE_HEADER),
      });
    } catch (error) {
      return result(...classify(error, this.options));
    }
  }

  private parseDestination(endpoint: string): URL | string {
    let url: URL;
    try {
      url = new URL(endpoint);
    } catch {
      return 'Endpoint is not a valid URL';
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'Endpoint must use http or https';

    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (!this.options.allowPrivateNetworks && isIP(host) && !isPublicAddress(host)) {
      return new BlockedDestinationError(host).message;
    }
    return url;
  }

  private async readBody(body: AsyncIterable<Uint8Array> | null): Promise<string> {
    if (!body) return '';
    const decoder = new TextDecoder();
    let received = 0;
    let text = '';
    for await (const chunk of body) {
      received += chunk.byteLength;
      if (received > this.options.maxResponseBytes) throw new ResponseTooLargeError();
      text += decoder.decode(chunk, { stream: true });
    }
    return text + decoder.decode();
  }
}

function classify(error: unknown, options: GatewayOptions): [InvocationStatus, Partial<GatewayResult>] {
  const chain: unknown[] = [];
  for (let current = error; current instanceof Error && chain.length < 5; current = current.cause) {
    chain.push(current);
  }

  if (chain.some((e) => e instanceof ResponseTooLargeError)) {
    return ['response_too_large', { error: `Response exceeded ${options.maxResponseBytes} bytes` }];
  }
  if (chain.some((e) => e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError'))) {
    return ['timeout', { error: `Agent did not respond within ${options.timeoutMs} ms` }];
  }
  const blocked = chain.find((e) => e instanceof BlockedDestinationError);
  if (blocked instanceof Error) return ['blocked_destination', { error: blocked.message }];

  const last = chain[chain.length - 1];
  return ['network_error', { error: last instanceof Error ? last.message : 'Could not reach the agent' }];
}
