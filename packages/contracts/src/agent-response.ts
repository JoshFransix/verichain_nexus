import { keccak256, toBytes, type Address } from "viem";

export const SIGNATURE_HEADER = "x-verichain-signature";
export const REQUEST_ID_HEADER = "x-verichain-request-id";

export const agentResponseTypes = {
  AgentResponse: [
    { name: "agentId", type: "uint256" },
    { name: "requestId", type: "string" },
    { name: "promptHash", type: "bytes32" },
    { name: "responseHash", type: "bytes32" },
  ],
} as const;

export function agentResponseDomain(chainId: number, verifyingContract: Address) {
  return { name: "VeriChain Nexus", version: "1", chainId, verifyingContract } as const;
}

export interface AgentResponseInput {
  agentId: bigint | number;
  requestId: string;
  prompt: string;
  response: string;
}

export function agentResponseMessage({ agentId, requestId, prompt, response }: AgentResponseInput) {
  return {
    agentId: BigInt(agentId),
    requestId,
    promptHash: keccak256(toBytes(prompt)),
    responseHash: keccak256(toBytes(response)),
  };
}

export function agentResponseTypedData(chainId: number, verifyingContract: Address, input: AgentResponseInput) {
  return {
    domain: agentResponseDomain(chainId, verifyingContract),
    types: agentResponseTypes,
    primaryType: "AgentResponse" as const,
    message: agentResponseMessage(input),
  };
}
