import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

const key = generatePrivateKey();
console.log(`SIGNER_PRIVATE_KEY=${key}`);
console.log(`Signer address to register on-chain: ${privateKeyToAccount(key).address}`);
