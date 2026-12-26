# ==========================================
# ScoreBlock Multi-Stage Dockerfile
# ARM64 & AMD64 ready (Oracle Cloud / Coolify)
# Zero native binaries, Non-Root runtime
# ==========================================

FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci || npm install

COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY public ./public
COPY src ./src

ENV VITE_BASE_PATH=/
RUN npm run build

FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/data
ENV DIST_DIR=/app/dist

COPY --from=builder /app/dist ./dist
COPY server ./server

RUN mkdir -p /data/sessions /data/shares \
    && chown -R node:node /app /data

VOLUME ["/data"]

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/api/health || exit 1

USER node

CMD ["node", "server/index.mjs"]
