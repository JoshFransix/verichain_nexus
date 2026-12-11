# 3. Route agent calls through an authenticated gateway

Status: accepted

## Context

The browser called each agent's endpoint directly. Every agent had to allow CORS, nothing limited how often anyone could call an agent, no outcome or latency was recorded, and the agent never learned who was calling.

Moving the call to the server fixes those problems but creates new ones. The server now fetches URLs that anyone can register on-chain, so it can be aimed at internal services (SSRF), and it can be used to flood someone else's endpoint.

## Decision

`POST /api/agents/:id/invoke` calls the agent from the API.

**Identity.** Callers sign in with Ethereum (EIP-4361). Nonces are single-use and stored in Postgres. The domain, chain id and validity window are checked, and signatures are verified through the RPC so smart-contract wallets work too. The session is a random token in an httpOnly cookie, and only its SHA-256 hash is stored, so a database leak does not leak live sessions.

**Destination safety.**
- Only http and https.
- Redirects are refused rather than followed.
- IP literals are checked before connecting, and hostnames are checked inside the socket's DNS lookup, so the address that is validated is the one that is used. This closes DNS rebinding, where a name resolves to a public address during a check and a private one at connect time.
- `GATEWAY_ALLOW_PRIVATE_NETWORKS` turns the check off for local development only.

**Resource limits.** Each call has a timeout and a response size cap. The body is read as a stream and abandoned once it exceeds the cap.

**Rate limits.** Fixed one-minute windows in Postgres, one per caller and one per agent. The per-agent limit stops the gateway from being used to flood an endpoint. Counting with a single upsert keeps the limits correct across several API instances without adding Redis.

**Observability.** Every call records status, HTTP status and latency, and the agent receives `x-verichain-request-id` and `x-verichain-caller`. Prompts and responses are not stored. Per-agent success rate and p50 and p95 latency come from `percentile_cont` over the last 24 hours.

## Consequences

- Agents no longer need CORS and can attribute requests to a wallet.
- Agent failures return HTTP 200 with a `status` field. Gateway errors such as auth, validation, rate limits and unknown agents use their own HTTP codes, so clients can tell "the agent failed" apart from "the request was refused".
- Fixed windows allow a burst of up to twice the limit at a window boundary. That is acceptable for abuse protection. A sliding window would cost an extra query per call.
- In production the web app and API run on different sites, which requires `COOKIE_SECURE=true` (SameSite=None; Secure).
