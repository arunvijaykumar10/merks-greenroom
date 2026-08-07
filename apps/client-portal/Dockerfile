# syntax=docker/dockerfile:1

ARG NODE_VERSION=25.2.1
ARG PNPM_VERSION=10.26.0

################################################################################
# Use node image for base image for all stages.
FROM node:${NODE_VERSION}-alpine AS base

# Set working directory for all build stages.
WORKDIR /usr/src/app

# Install pnpm, gettext for envsubst, and curl for health checks.
RUN --mount=type=cache,target=/root/.npm \
    npm install -g pnpm@${PNPM_VERSION} && \
    apk add --no-cache gettext curl

################################################################################
# Create a stage for installing dependencies.
FROM base AS deps

# Download dependencies as a separate step to take advantage of Docker's caching.
RUN --mount=type=bind,source=package.json,target=package.json \
    --mount=type=bind,source=pnpm-lock.yaml,target=pnpm-lock.yaml \
    --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts

################################################################################
# Create a stage for building the application.
FROM deps AS build

# Copy source files for build
COPY package.json pnpm-lock.yaml ./
COPY src ./src
COPY public ./public
COPY *.config.* .
COPY tsconfig*.json .
COPY index.html .

# Install all dependencies and build
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts && \
    CI=false pnpm run build

################################################################################
# Create a new stage to run the application with minimal runtime dependencies
FROM base AS final

# Environment variables that can be overridden by ECS
ENV NODE_ENV=production PORT=3000

# Copy and set up entrypoint script, then change ownership
COPY docker-entrypoint.sh /usr/local/bin/
COPY package.json ./
COPY public ./public
COPY vite.config.ts .
COPY --from=deps /usr/src/app/node_modules ./node_modules
COPY --from=build /usr/src/app/dist ./dist

RUN chmod +x /usr/local/bin/docker-entrypoint.sh && \
    chown -R node:node /usr/src/app

# Switch to non-root user
USER node

# Expose the port that the application listens on.
EXPOSE 3000

# Use entrypoint to generate config at runtime
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["pnpm", "start"]