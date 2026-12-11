# 1. Index contract state into Postgres

Status: accepted

## Context

The web app read the registry straight from the contract. `getActiveAgents` and `getAgentsByOwner` loop over every agent, so each call grows with the size of the registry and eventually exceeds RPC limits. Search ran in the browser over the full list, and there was no pagination.

## Decision

The contract stays the source of truth for ownership and agent state. A NestJS service indexes it into Postgres, and the web app reads lists and details from the API. Writes still go from the user's wallet to the contract.

The indexer polls `eth_getLogs` in fixed block ranges. Events carry only the agent id, so for every agent touched in a range it reads the full agent with `getAgentById` through multicall. Events, agent rows and the cursor are written in one transaction, so a crash can never leave the cursor ahead of the data, and replaying a range is harmless.

Agent state is read at the confirmed head instead of at the end of each range. Reading historical state needs an archive node, which free RPC tiers do not reliably provide. The trade-off is that during a backfill a row can briefly show a newer state than the cursor, which is acceptable because the row always converges to the confirmed head.

## Consequences

- Lists are paginated with a keyset cursor on agent id, and search, owner and capability filters run in SQL with indexes.
- Newly registered agents appear after a short delay (confirmations plus the poll interval). The detail page polls until the agent is indexed.
- One database holds one contract. The indexer refuses to start against a database built for a different address.
