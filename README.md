# VeriChain Nexus

An on-chain registry for AI agents. Owners register an agent (name, endpoint, capabilities) with a wallet transaction on Sepolia, and anyone can browse the registry and send prompts to active agents.

## Architecture

```
wallet ──tx──▶ AgentRegistry (Sepolia) ◀──logs + multicall── indexer ──▶ Postgres
                                                                             │
web (Next.js) ◀──────────────── REST /api/agents ◀── NestJS API ◀────────────┘
```

```
apps/
  web/          Next.js 16 (App Router), wagmi + viem, TanStack Query, Tailwind
  web-e2e/      Playwright tests
  api/          NestJS: chain indexer, agents API, SIWE auth, invocation gateway
  reference-agent/  Minimal agent that signs every response (EIP-712)
packages/
  contracts/    AgentRegistry.sol, Hardhat tests, generated typed ABI
  types/        DTOs and domain types shared by web and api
docs/adr/       Architecture decision records
```

- The contract is the source of truth. Writes go from the user's wallet straight to the chain.
- The indexer follows confirmed blocks, stores events and agent state in Postgres, and repairs itself after reorgs. See [ADR 1](docs/adr/0001-index-contract-state-into-postgres.md) and [ADR 2](docs/adr/0002-reorg-handling.md).
- Prompts go through an authenticated gateway with SSRF protection, timeouts, rate limits and latency tracking. See [ADR 3](docs/adr/0003-invocation-gateway.md).
- Agents can sign responses with a key registered on-chain. The gateway and the browser each verify the signature, and the browser checks against the contract, not the API. See [ADR 4](docs/adr/0004-verifiable-agent-responses.md).
- The web app reads paginated, searchable data from the API. The ABI and DTOs are shared packages, so a contract or API change breaks the build instead of production.

## Getting started

Requires Node 22 (see `.nvmrc`) and Docker.

```bash
npm install
npm run db:up
cp apps/api/.env.example apps/api/.env    # set RPC_URL
cp apps/web/.env.example apps/web/.env
npm run dev
```

| Service  | Default port |
| -------- | ------------ |
| web      | 3000         |
| api      | 3333         |
| postgres | 5434         |

Migrations run when the API starts. To call an agent running on your machine, set `GATEWAY_ALLOW_PRIVATE_NETWORKS=true` in the api env. Never enable it in production.

## API

| Endpoint                | Description                                                              |
| ----------------------- | ------------------------------------------------------------------------ |
| `GET /api/agents`       | `q`, `status` (active, inactive, all), `owner`, `capability`, `limit`, `cursor` |
| `GET /api/agents/:id`   | Agent with its on-chain event history                                    |
| `GET /api/agents/:id/stats` | Calls, success rate, p50 and p95 latency over 24 hours               |
| `POST /api/agents/:id/invoke` | Send `{ prompt }` to the agent. Requires a session                 |
| `GET /api/auth/nonce`   | Nonce for a Sign-In with Ethereum message                                |
| `POST /api/auth/verify` | `{ message, signature }`. Sets an httpOnly session cookie                |
| `GET /api/auth/session`, `POST /api/auth/logout` | Current session, sign out                       |
| `GET /api/health`       | Database status and indexer lag                                          |

## Scripts

```bash
npm run dev                # web and api together
npm run build
npm run test               # contract and api tests
npm run lint
npx nx run-many -t typecheck
npx nx e2e @verichain-nexus/web-e2e
npm run contracts:compile  # compile and regenerate the typed ABI
npm run db:generate        # create a migration after editing the schema
```

API tests run against PGlite, an in-process Postgres engine, so they need no Docker.

## Running the reference agent

```bash
npm run keygen -w @verichain-nexus/reference-agent   # prints a signer key and its address
cp apps/reference-agent/.env.example apps/reference-agent/.env
npm run agent
```

Register an agent with endpoint `http://localhost:4000` and the printed signer address, put its id in `AGENT_ID`, and restart the agent. Calling a local endpoint needs `GATEWAY_ALLOW_PRIVATE_NETWORKS=true` in the api env.

## Deploying the contract

```bash
cp packages/contracts/.env.example packages/contracts/.env   # fill in RPC URL and key
cd packages/contracts && npm run deploy
```

Then update `NEXT_PUBLIC_CONTRACT_ADDRESS` in the web env, and `CONTRACT_ADDRESS` and `START_BLOCK` in the api env. Use a fresh database for a new contract.

## Deploying the API

The API, indexer, Postgres and reference agent run on a single host with Docker Compose behind Caddy, and the Vercel app proxies `/api` to it. See [deploy/README.md](deploy/README.md).

## CI

GitHub Actions runs `nx affected` for typecheck, lint, test and build on every push and pull request, checks that the committed ABI matches the contract source, and runs the Playwright suite.

## Roadmap

1. ~~Event indexer and paginated agents API.~~
2. ~~Invocation gateway with SIWE auth, rate limits and latency metrics.~~
3. ~~Verifiable responses signed with EIP-712 and checked in the browser.~~
