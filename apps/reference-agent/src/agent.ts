import { agentResponseTypedData, REQUEST_ID_HEADER, SIGNATURE_HEADER } from '@verichain-nexus/contracts';
import { createServer, type IncomingMessage, type Server } from 'http';
import type { Address, Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

export interface AgentConfig {
  agentId: bigint;
  signerKey: Hex;
  chainId: number;
  contractAddress: Address;
}

const MAX_BODY_BYTES = 16 * 1024;

export function respond(prompt: string) {
  const words = prompt.split(/\s+/).filter(Boolean);
  return JSON.stringify({
    reply: `You asked: "${prompt}"`,
    wordCount: words.length,
    longestWord: words.reduce((longest, word) => (word.length > longest.length ? word : longest), ''),
  });
}

export function createAgentServer(config: AgentConfig): Server {
  const account = privateKeyToAccount(config.signerKey);

  return createServer(async (req, res) => {
    if (req.method !== 'POST') {
      res.writeHead(405, { allow: 'POST' }).end();
      return;
    }

    const requestId = req.headers[REQUEST_ID_HEADER];
    if (typeof requestId !== 'string' || requestId.length === 0) {
      res.writeHead(400).end(`Missing ${REQUEST_ID_HEADER} header`);
      return;
    }

    let prompt: string;
    try {
      const body = JSON.parse(await readBody(req)) as { prompt?: unknown };
      if (typeof body.prompt !== 'string') throw new Error('prompt must be a string');
      prompt = body.prompt;
    } catch (error) {
      res.writeHead(400).end(error instanceof Error ? error.message : 'Invalid request body');
      return;
    }

    const output = respond(prompt);
    const signature = await account.signTypedData(
      agentResponseTypedData(config.chainId, config.contractAddress, {
        agentId: config.agentId,
        requestId,
        prompt,
        response: output,
      }),
    );

    res.writeHead(200, { 'content-type': 'application/json', [SIGNATURE_HEADER]: signature }).end(output);
  });
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}
