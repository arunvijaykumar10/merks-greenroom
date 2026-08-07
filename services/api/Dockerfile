# syntax=docker/dockerfile:1

# Make sure RUBY_VERSION matches the Ruby version in .ruby-version
ARG RUBY_VERSION=3.4.5
FROM ruby:$RUBY_VERSION-slim AS base

# Rails app lives here
WORKDIR /rails

# Install base packages
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y curl libjemalloc2 libvips postgresql-client procps && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Set build environment (RAILS_ENV will be set by ECS task definition)
ENV BUNDLE_DEPLOYMENT="1" \
    BUNDLE_PATH="/usr/local/bundle" \
    RAILS_LOG_TO_STDOUT="1" \
    RAILS_SERVE_STATIC_FILES="1"

# Throw-away build stage to reduce size of final image
FROM base AS build

# Install packages needed to build gems
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential git libpq-dev libyaml-dev pkg-config && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Copy application code first
COPY . .

# Install application gems (this will generate Gemfile.lock dynamically)
RUN bundle install && \
    rm -rf ~/.bundle/ "${BUNDLE_PATH}"/ruby/*/cache "${BUNDLE_PATH}"/ruby/*/bundler/gems/*/.git && \
    bundle exec bootsnap precompile --gemfile

# Precompile bootsnap code for faster boot times
RUN bundle exec bootsnap precompile app/ lib/
# Final stage for app image
FROM base

# Copy built artifacts: gems, application
COPY --from=build "${BUNDLE_PATH}" "${BUNDLE_PATH}"
COPY --from=build /rails /rails

# Set AWS ECS environment variables
ENV TARGET_PORT=${PORT} \
    ENVIRONMENT=${ENVIRONMENT} \
    API_CORS_ORIGINS="${API_CORS_ORIGINS}" \
    GR_API_DATABASE_HOST=${GR_API_DATABASE_HOST} \
    GR_API_DATABASE_PORT=${GR_API_DATABASE_PORT} \
    GR_API_DATABASE_NAME=${GR_API_DATABASE_NAME} \
    GR_API_DATABASE_USER=${GR_API_DATABASE_USER} \
    GR_API_DATABASE_PASSWORD=${GR_API_DATABASE_PASSWORD} \
    GR_REDIS_SIDEKIQ_HOST=${GR_REDIS_SIDEKIQ_HOST} \
    GR_REDIS_SIDEKIQ_PORT=${GR_REDIS_SIDEKIQ_PORT} \
    GR_REDIS_SIDEKIQ_DB=${GR_REDIS_SIDEKIQ_DB} \
    COGNITO_USER_POOL_ID=${COGNITO_USER_POOL_ID} \
    COGNITO_API_CLIENT_ID=${COGNITO_API_CLIENT_ID} \
    COGNITO_API_CLIENT_SECRET=${COGNITO_API_CLIENT_SECRET} \
    AWS_BUCKET=${AWS_BUCKET} \
    AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID} \
    AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY} \
    AWS_REGION=${AWS_REGION} \
    RAILS_SECRET_KEY_BASE=${RAILS_SECRET_KEY_BASE} \
    APP_HOST=${APP_HOST}

# Run and own only the runtime files as a non-root user for security
RUN groupadd --system --gid 1000 rails && \
    useradd rails --uid 1000 --gid 1000 --create-home --shell /bin/bash && \
    chown -R rails:rails db log storage tmp && \
    echo "alias be='bundle exec'" >> /home/rails/.bashrc && \
    echo "alias logs='tail -f log/\${RAILS_ENV}.log'" >> /home/rails/.bashrc

USER 1000:1000

# Start Rails server directly on port 3000
EXPOSE 3000
CMD ["./bin/rails", "server", "-b", "0.0.0.0", "-p", "3000"]