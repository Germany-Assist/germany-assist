# syntax=docker/dockerfile:1

# Base images pinned to Docker Hub manifest-list digests verified 2026-12-16.
########## Stage 1: build the client bundle ##########
# Vite outputs to ../server/public, so the server dir must exist next to client/.
FROM node:22-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS client-build
WORKDIR /build

# VITE_* vars are baked into the bundle at build time
ARG VITE_NODE_ENV=staging
ARG VITE_GOOGLE_CLIENT_ID=""
ARG VITE_STRIPE_PUBLISHABLE_KEY=""
ENV VITE_NODE_ENV=$VITE_NODE_ENV \
    VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID \
    VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY

COPY client/package*.json client/
RUN npm ci --prefix client
COPY client/ client/
RUN mkdir -p server
RUN npm run build --prefix client

########## Stage 2: server runtime ##########
FROM node:22-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070
ENV NODE_ENV=staging
WORKDIR /app

COPY --chown=node:node server/package*.json ./
RUN npm ci --omit=dev

COPY --chown=node:node server/src ./src
COPY --chown=node:node readme.md ./readme.md
COPY --from=client-build --chown=node:node /build/server/public ./public

RUN mkdir -p /app/logs && chown -R node:node /app/logs

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Env comes from the container environment (docker-compose.staging.yml)
CMD ["node", "src/index.js"]
