# -------------------------
# Stage 1: Builder
# -------------------------
FROM node:26.15.0-alpine AS builder

WORKDIR /app

# Copy root package files (workspace-aware)
COPY package*.json ./

# Copy the backend and shared workspaces
COPY packages/backend ./packages/backend
COPY packages/shared ./packages/shared

# Install only the backend workspaces. The root postinstall builds shared.
RUN npm ci --workspace=@muminbook/backend --workspace=@muminbook/shared
RUN npm run build --workspace=@muminbook/backend

# -------------------------
# Stage 2: Production Runner
# -------------------------
FROM node:26.15.0-alpine

WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -S nodejs && adduser -S appuser -G nodejs

# Copy node_modules (workspace symlinks exist here)
COPY --from=builder /app/node_modules ./node_modules

# Ensure packages directory exists
RUN mkdir -p packages

# Copy shared workspace (required for symlink resolution)
COPY --from=builder /app/packages/shared ./packages/shared

# Copy backend build output
COPY --from=builder /app/packages/backend/dist ./dist
COPY --from=builder /app/packages/backend/package.json ./package.json

# Copy JSON data
COPY --from=builder /app/packages/backend/json ./json

USER appuser

EXPOSE 4004

CMD ["node", "dist/index.js"]
