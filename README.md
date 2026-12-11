# VeriChain Nexus

An on-chain registry for AI agents. Owners register an agent (name, endpoint, capabilities) with a wallet transaction on Sepolia, and anyone can browse the registry and send prompts to active agents.

## Architecture

```
apps/
  web/          Next.js 16 (App Router), wagmi + viem, Tailwind
  web-e2e/      Playwright tests
  api/          NestJS service (indexer and gateway, see Roadmap)
packages/
  contracts/    AgentRegistry.sol, Hardhat tests, generated typed ABI
  types/        Domain types shared across apps
```

The contract is the source of truth for ownership and agent state. The web app reads it directly through wagmi, using a typed ABI exported from `packages/contracts`, so contract changes surface as compile errors in the frontend.

## Getting started

Requires Node 22 (see `.nvmrc`).

```bash
npm install
cp apps/web/.env.example apps/web/.env
npm run web
```

| Service | Default port |
| ------- | ------------ |
| web     | 3000         |
| api     | 3333         |

## Scripts

```bash
npm run dev                # web and api together
npm run build              # build everything
npm run test               # contract tests
npm run lint
npx nx run-many -t typecheck
npx nx e2e @verichain-nexus/web-e2e
npm run contracts:compile  # compile and regenerate the typed ABI
```

## Deploying the contract

```bash
cp packages/contracts/.env.example packages/contracts/.env   # fill in RPC URL and key
cd packages/contracts && npm run deploy
```

Then set `NEXT_PUBLIC_CONTRACT_ADDRESS` in `apps/web/.env` and in the Vercel project settings.

## CI

GitHub Actions runs `nx affected` for typecheck, lint, test and build on every push and pull request, checks that the committed ABI matches the contract source, and runs the Playwright suite.

## Roadmap

1. Event indexer in the API, backed by Postgres, serving paginated and searchable agent data.
2. Invocation gateway: agent calls go through the API with timeouts, rate limits, SIWE auth and latency metrics.
3. Verifiable responses: agents sign responses with a key registered on-chain (EIP-712), and the UI verifies them.
