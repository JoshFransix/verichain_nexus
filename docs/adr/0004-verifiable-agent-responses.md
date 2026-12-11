# 4. Make agent responses verifiable with EIP-712 signatures

Status: accepted

## Context

After ADR 3 every response passes through the gateway. A user who sees a response has to trust that the agent produced it and that neither the gateway nor anything in between changed it. The registry proves who owns an agent, but nothing proves who wrote a given answer.

## Decision

Each agent can register a **signer** address on-chain, separate from its owner. The agent server holds the signer key and the owner wallet stays offline. The owner can rotate or revoke the signer with `setAgentSigner`, and every change emits `AgentSignerUpdated`, which the indexer records as history.

For every request the agent signs EIP-712 typed data:

```
AgentResponse(uint256 agentId, string requestId, bytes32 promptHash, bytes32 responseHash)
domain: name "VeriChain Nexus", version "1", chainId, verifyingContract = registry
```

- `requestId` comes from the gateway, so a signature cannot be replayed for another call.
- `promptHash` and `responseHash` are keccak256 of the exact UTF-8 bytes, which binds the answer to the question.
- The domain binds the signature to one registry on one chain, so it cannot be reused for another deployment.

The signature travels in the `x-verichain-signature` response header, so the body stays untouched and agents can return any content type.

Verification happens twice, for different reasons:

1. The **gateway** verifies against the indexed signer and stores `verified`, `invalid`, `missing` or `no_signer` with each call. That feeds the verified rate in agent stats.
2. The **browser** verifies again with its own copy of the typed-data definition and the signer it reads from the contract, not from the API. The badge a user sees therefore does not depend on trusting the API.

The typed-data definition lives in `packages/contracts`, and the API, web app and reference agent all import it, so the three cannot drift apart.

## Consequences

- An agent can prove authorship of a response, and anyone holding the response, prompt, request id and signature can check it later without VeriChain.
- Signing is opt-in. Agents without a signer still work and are shown as "Not verifiable".
- Signers are EOAs. Verification uses ECDSA recovery, so contract wallets cannot be signers. That is acceptable because the signer is a server key, not a user wallet.
- Responses must be valid UTF-8. Anything else is decoded lossily and fails verification, which is the correct outcome.
- This proves who wrote a response, not that it is correct. Reputation and dispute handling are separate problems.
