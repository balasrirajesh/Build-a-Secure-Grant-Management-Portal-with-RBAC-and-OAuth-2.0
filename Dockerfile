# ─────────────────────────────────────────────────────────────────────────────
# Stage 1: Install production dependencies only
# ─────────────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

COPY package*.json ./

# Install ONLY production deps to keep the layer small
RUN npm ci --omit=dev

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2: Final runtime image
# ─────────────────────────────────────────────────────────────────────────────
FROM node:20-alpine

# Security: add wget for health-check, then clean cache
RUN apk add --no-cache wget

WORKDIR /app

# Copy installed production modules from previous stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source
COPY . .

# Make entrypoint executable
RUN chmod +x /app/entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["/bin/sh", "/app/entrypoint.sh"]
