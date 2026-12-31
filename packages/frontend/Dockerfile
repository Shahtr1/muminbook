# -------------------------
# Stage 1: Builder
# -------------------------
FROM node:26.15.0-alpine AS builder

WORKDIR /app

# Build arg for Vite
ARG VITE_API_URL=http://localhost:4004
ENV VITE_API_URL=$VITE_API_URL

# Copy root package files (workspace-aware)
COPY package*.json ./

# Copy all workspace packages
COPY packages ./packages

# Install dependencies (workspace supported)
RUN npm ci

# Build frontend only
COPY scripts/workspace-boundaries.mjs ./scripts/workspace-boundaries.mjs
RUN npm run build --workspace=@muminbook/frontend


# -------------------------
# Stage 2: Nginx Runner
# -------------------------
FROM nginx/nginx-unprivileged:1.30.8-alpine

# Copy custom nginx config
COPY packages/frontend/nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets
COPY --from=builder /app/packages/frontend/dist /usr/share/nginx/html

USER 101:101

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["wget", "--no-verbose", "--tries=1", "--spider", "http://127.0.0.1:8080/health"]

CMD ["nginx", "-g", "daemon off;"]
