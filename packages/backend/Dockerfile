# -------------------------
# Stage 1: Builder
# -------------------------
FROM public.ecr.aws/docker/library/node:26.15.0-alpine AS builder

WORKDIR /app

# Copy root package files (workspace-aware)
COPY package*.json ./

# Copy the workspaces used by the backend package graph
COPY packages/backend ./packages/backend
COPY packages/platform/core ./packages/platform/core
COPY packages/platform/server ./packages/platform/server
COPY packages/admin/server ./packages/admin/server
COPY packages/explorer/server ./packages/explorer/server
COPY packages/suhuf/server ./packages/suhuf/server

# Install the workspaces copied above and their platform-specific dependencies.
RUN npm ci
RUN npm run build --workspace=@muminbook/backend

# -------------------------
# Stage 2: Production Runner
# -------------------------
FROM public.ecr.aws/docker/library/node:26.15.0-alpine

WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -S nodejs && adduser -S appuser -G nodejs

# Copy node_modules (workspace symlinks exist here)
COPY --from=builder /app/node_modules ./node_modules

# Ensure packages directory exists
RUN mkdir -p packages

# Copy the platform workspaces used by the backend.
COPY --from=builder /app/packages/platform/core ./packages/platform/core
COPY --from=builder /app/packages/platform/server/package.json ./packages/platform/server/package.json
COPY --from=builder /app/packages/platform/server/dist ./packages/platform/server/dist
COPY --from=builder /app/packages/admin/server/package.json ./packages/admin/server/package.json
COPY --from=builder /app/packages/admin/server/dist ./packages/admin/server/dist
COPY --from=builder /app/packages/explorer/server/package.json ./packages/explorer/server/package.json
COPY --from=builder /app/packages/explorer/server/dist ./packages/explorer/server/dist
COPY --from=builder /app/packages/suhuf/server/package.json ./packages/suhuf/server/package.json
COPY --from=builder /app/packages/suhuf/server/dist ./packages/suhuf/server/dist

# Copy backend build output
COPY --from=builder /app/packages/backend/dist ./dist
COPY --from=builder /app/packages/backend/package.json ./package.json

# Copy JSON data
COPY --from=builder /app/packages/backend/json ./json

USER appuser

EXPOSE 4004

CMD ["node", "dist/index.js"]
