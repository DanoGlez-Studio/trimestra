# Trimestra production image (Next.js standalone server).
#
#   docker build -t trimestra .
#
# The same image runs every edition; TRIMESTRA_MODE chooses it at runtime.
# On start it applies database migrations; in demo mode it also loads the
# sample data and resets it every day at 00:00 (Europe/Madrid).

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

# ---- dependencies ----
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
COPY packages/core/package.json packages/core/
RUN pnpm install --frozen-lockfile

# ---- build ----
FROM base AS build
COPY --from=deps /repo/node_modules ./node_modules
COPY --from=deps /repo/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /repo/packages/core/node_modules ./packages/core/node_modules
COPY . .
# Git does not keep empty folders: make sure public/ exists for the runtime COPY.
RUN mkdir -p apps/web/public
# Build-time placeholders only: no page touches the database during the build,
# and these values do not reach the final image.
ENV NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_URL=mysql://build:build@127.0.0.1:3306/build \
    BETTER_AUTH_SECRET=build-time-placeholder-not-used-at-runtime
RUN pnpm --filter @trimestra/web build && pnpm --filter @trimestra/web build:scripts

# ---- runtime ----
FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    TZ=Europe/Madrid \
    MIGRATIONS_DIR=/app/drizzle
RUN apk add --no-cache tzdata wget && addgroup -S trimestra && adduser -S trimestra -G trimestra
WORKDIR /app

COPY --from=build --chown=trimestra:trimestra /repo/apps/web/.next/standalone ./
COPY --from=build --chown=trimestra:trimestra /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=trimestra:trimestra /repo/apps/web/public ./apps/web/public
COPY --from=build --chown=trimestra:trimestra /repo/apps/web/drizzle ./drizzle
COPY --from=build --chown=trimestra:trimestra /repo/apps/web/dist-scripts ./scripts
COPY --chown=trimestra:trimestra docker/entrypoint.sh ./entrypoint.sh

USER trimestra
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

ENTRYPOINT ["sh", "./entrypoint.sh"]
