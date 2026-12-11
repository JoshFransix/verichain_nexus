FROM node:22-alpine AS manifests
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/reference-agent/package.json apps/reference-agent/
COPY apps/web/package.json apps/web/
COPY apps/web-e2e/package.json apps/web-e2e/
COPY packages/contracts/package.json packages/contracts/
COPY packages/types/package.json packages/types/

FROM manifests AS build
RUN npm ci --no-audit --no-fund
COPY . .
RUN NX_DAEMON=false npx nx build api --skip-nx-cache

FROM manifests AS api-deps
RUN npm ci --omit=dev --no-audit --no-fund -w @verichain-nexus/api

FROM node:22-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=api-deps /app/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./dist
USER node
EXPOSE 3333
CMD ["node", "dist/main.js"]

FROM manifests AS agent-deps
RUN npm ci --omit=dev --no-audit --no-fund -w @verichain-nexus/reference-agent

FROM node:22-alpine AS reference-agent
ENV NODE_ENV=production
WORKDIR /app
COPY --from=agent-deps /app/node_modules ./node_modules
COPY packages/contracts/package.json packages/contracts/
COPY packages/contracts/src packages/contracts/src
COPY apps/reference-agent/package.json apps/reference-agent/
COPY apps/reference-agent/src apps/reference-agent/src
USER node
EXPOSE 4000
CMD ["node_modules/.bin/tsx", "apps/reference-agent/src/main.ts"]
