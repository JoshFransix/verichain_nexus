# 2. Handle chain reorganizations with confirmations and a hash check

Status: accepted

## Context

Blocks near the chain head can be replaced. If the indexer stores data from a block that is later dropped, the API serves agents or events that never happened.

## Decision

Two layers:

1. The indexer only processes blocks at least `INDEXER_CONFIRMATIONS` behind the head (default 3).
2. The cursor stores the hash of the last indexed block. Every tick compares it with the canonical hash for that height. On a mismatch the indexer rewinds `INDEXER_REORG_DEPTH` blocks, deletes events above that point, re-reads every agent those events touched, deletes agents that no longer exist, and resumes from the rewind point.

Waiting for finality (about 13 minutes on Ethereum) would avoid reorgs entirely but makes a freshly registered agent invisible for too long.

## Consequences

- Shallow reorgs are absorbed by the confirmation window, and deeper ones are detected and repaired.
- A reorg deeper than `INDEXER_REORG_DEPTH` would still be detected but only partially repaired. The default of 64 blocks is far beyond reorgs seen on Ethereum since the merge.
- The behavior is covered by tests that simulate a fork against a real Postgres engine.
