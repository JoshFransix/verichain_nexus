# Deploying to a VPS

The API, indexer, Postgres and reference agent run on one host with Docker Compose. Caddy terminates TLS and gets certificates from Let's Encrypt. The web app stays on Vercel and proxies `/api/*` to the API, so the browser only ever talks to one origin and the session cookie is first-party.

```
browser ──> vercel (web, /api rewrite) ──> api.<domain> (caddy) ──> api ──> postgres
                                                                     └──> agent.<domain> (caddy) ──> reference-agent
```

## Requirements

- Docker with the Compose plugin
- Ports 80 and 443 open
- Two DNS A records pointing at the host, for example `api.example.com` and `agent.example.com`
- About 2 GB of memory for the image build. On a 1 GB host, add swap first.

## First deploy

```sh
git clone <repo-url> verichain && cd verichain/deploy
cp .env.example .env
```

Fill in `.env`:

| Variable | Value |
| --- | --- |
| `API_DOMAIN`, `AGENT_DOMAIN` | The two hostnames from your DNS records |
| `WEB_ORIGINS` | The Vercel URL, comma separated if there are several. Sign-in messages from any other host are rejected. |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24`. Hex keeps it safe to embed in the connection URL. |
| `RPC_URL` | A Sepolia RPC endpoint |
| `CONTRACT_ADDRESS`, `START_BLOCK` | From the contract deploy output |

```sh
docker compose up -d --build
docker compose logs -f api
curl https://api.example.com/api/health
```

The indexer starts from `START_BLOCK` and catches up within a minute or two.

## Reference agent

The agent signs over its on-chain id, so it is started after it has been registered.

1. Generate a signer key on the host. It is printed once; put it straight into `.env` as `SIGNER_PRIVATE_KEY`.

   ```sh
   docker compose run --rm --no-deps reference-agent node_modules/.bin/tsx apps/reference-agent/src/keygen.ts
   ```

2. Register an agent in the web app with endpoint `https://agent.example.com` and the signer address from step 1.
3. Set `AGENT_ID` in `.env` to the new id and start it:

   ```sh
   docker compose --profile agent up -d --build
   ```

## Vercel

Set these environment variables on the project and redeploy:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | The registry address |
| `API_PROXY_URL` | `https://api.example.com` |

Leave `NEXT_PUBLIC_API_URL` unset so requests go through the rewrite.

## Updating

```sh
git pull
docker compose --profile agent up -d --build
```

Migrations run when the API starts, under an advisory lock.

## Backups

```sh
docker compose exec -T postgres pg_dump -U verichain verichain | gzip > verichain-$(date +%F).sql.gz
```

Everything in the database can be rebuilt from the chain by the indexer except sessions, invocation history and rate limit counters.
