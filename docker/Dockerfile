# syntax=docker/dockerfile:1
# Build from the repo root:  docker build -f docker/Dockerfile .

FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /repo

# ---- build: install everything, build all packages, extract a prod-only server ----
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/server/package.json apps/server/
COPY apps/extension/package.json apps/extension/
COPY apps/web/package.json apps/web/
COPY packages/config/package.json packages/config/
COPY packages/core/package.json packages/core/
COPY packages/db/package.json packages/db/
COPY packages/errors/package.json packages/errors/
COPY packages/extractors/package.json packages/extractors/
COPY packages/jobs/package.json packages/jobs/
COPY packages/query/package.json packages/query/
COPY packages/schemas/package.json packages/schemas/
COPY packages/sdk/package.json packages/sdk/
COPY packages/ui/package.json packages/ui/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm build --filter=@hako/server --filter=@hako/web
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm deploy --legacy --filter=@hako/server --prod /out/apps/server
RUN cp -r apps/web/dist /out/apps/web-dist

# ---- runtime ----
FROM node:24-slim AS runtime
ENV NODE_ENV=production \
    HAKO_DATA_DIR=/data \
    HAKO_PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /out/apps/server apps/server
COPY --from=build --chown=node:node /out/apps/web-dist apps/web/dist
# Ids are UUID v7: fail the build on a cached base image older than Node 24.16.
RUN node -e "require('node:crypto').randomUUIDv7()"
RUN mkdir -p /data && chown node:node /data \
 && printf "#!/bin/sh\nexec node /app/apps/server/dist/admin/main.js \"\$@\"\n" > /usr/local/bin/hako-admin \
 && chmod 755 /usr/local/bin/hako-admin
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.HAKO_PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/server/dist/main.js"]
