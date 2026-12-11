import { existsSync } from 'fs';
import { join } from 'path';
import { isAddress, isHex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { sepolia } from 'viem/chains';
import { createAgentServer } from './agent';

const envFile = join(__dirname, '..', '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const { AGENT_ID, SIGNER_PRIVATE_KEY, CONTRACT_ADDRESS, PORT = '4000' } = process.env;

if (!AGENT_ID || !/^\d+$/.test(AGENT_ID)) throw new Error('AGENT_ID must be the on-chain agent id');
if (!SIGNER_PRIVATE_KEY || !isHex(SIGNER_PRIVATE_KEY) || SIGNER_PRIVATE_KEY.length !== 66) {
  throw new Error('SIGNER_PRIVATE_KEY must be a 0x-prefixed 32 byte hex key. Run npm run keygen to create one.');
}
if (!CONTRACT_ADDRESS || !isAddress(CONTRACT_ADDRESS)) throw new Error('CONTRACT_ADDRESS must be the registry address');

const server = createAgentServer({
  agentId: BigInt(AGENT_ID),
  signerKey: SIGNER_PRIVATE_KEY,
  chainId: sepolia.id,
  contractAddress: CONTRACT_ADDRESS,
});

server.listen(Number(PORT), () => {
  const signer = privateKeyToAccount(SIGNER_PRIVATE_KEY).address;
  console.log(`Reference agent ${AGENT_ID} listening on http://localhost:${PORT}, signing as ${signer}`);
});
