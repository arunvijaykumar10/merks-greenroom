# Greenroom Docker Development Environment

This guide provides instructions for setting up and running the Greenroom application using Docker Compose.

## Prerequisites

- Docker and Docker Compose installed
- Git repository cloned locally

## Services Overview

The application consists of the following services:

- **db**: PostgreSQL 17.4 database
- **api**: Ruby on Rails API server
- **client**: React/Vite frontend application
- **apisk**: Sidekiq background job processor
- **valkey**: Redis-compatible in-memory data store
- **proxy**: Traefik reverse proxy

## Quick Start

1. **Clone the repository** (if not already done):
   ```bash
   git clone <repository-url>
   cd greenroom
   ```

2. **Environment setup**:
   The `.env` file is already configured with development defaults. Review and modify if needed.

3. **Build and start services**:
   ```bash
   docker-compose up --build
   ```

4. **Access the application**:
   - Frontend: http://localhost:5173
   - API: http://localhost:3000
   - Traefik Dashboard: http://localhost:8090
   - PostgreSQL: localhost:5432
   - Valkey/Redis: localhost:6379

## Individual Service Commands

### Start specific services:
```bash
# Database only
docker-compose up db

# API and dependencies
docker-compose up db valkey api

# Full stack
docker-compose up
```

### Build services:
```bash
# Build all services
docker-compose build

# Build specific service
docker-compose build api
```

### View logs:
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
```

## Database Setup

After starting the database service, initialize the Rails database:

```bash
# Run database migrations
docker-compose exec api bundle exec rails db:create db:migrate

# Seed database (if applicable)
docker-compose exec api bundle exec rails db:seed
```

## Development Workflow

### Rails Console:
```bash
docker-compose exec api bundle exec rails console
```

### Run Tests:
```bash
docker-compose exec api bundle exec rspec
```

### Install Dependencies:
```bash
# Ruby gems
docker-compose exec api bundle install

# Node packages
docker-compose exec client pnpm install
```

### Debugging:
The Rails container includes a debug alias. Use:
```bash
docker-compose exec api debug
```

## Environment Variables

Key environment variables (configured in `.env`):

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_NAME` | Database name | grdb |
| `DB_USER` | Database user | postgres |
| `DB_PASSWORD` | Database password | grm12345 |
| `SECRET_KEY` | Rails secret key | (configured) |
| `API_DOMAIN` | API domain | api.greenroom.com |
| `COGNITO_*` | AWS Cognito settings | (configured) |

## Ports

| Service | Internal Port | External Port |
|---------|---------------|---------------|
| API | 80 | 3000 |
| Client | 80 | 5173 |
| Database | 5432 | 5432 |
| Valkey | 6379 | 6379 |
| Traefik | 80, 8080 | 80, 8090 |

## Troubleshooting

### Common Issues:

1. **Port conflicts**: Ensure ports 3000, 5173, 5432, 6379, 80, and 8090 are available
2. **Permission issues**: Run with `sudo` if needed on Linux
3. **Build failures**: Clear Docker cache with `docker system prune`

### Reset Environment:
```bash
# Stop all services
docker-compose down

# Remove volumes (WARNING: This deletes database data)
docker-compose down -v

# Rebuild from scratch
docker-compose up --build --force-recreate
```

### View Service Status:
```bash
docker-compose ps
```

## Building for Different Environments

The client-portal has environment-specific Dockerfiles that bake in environment variables during build:

### Development Build
```bash
cd apps/client-portal
docker build -f Dockerfile.dev -t greenroom-web-dev .
```

### Staging Build
```bash
cd apps/client-portal
docker build -f Dockerfile.staging -t greenroom-web-staging .
```

### Production Build
```bash
cd apps/client-portal
docker build -f Dockerfile -t greenroom-web-prod .
```
# Tag for ECR
docker tag greenroom-web-dev:latest 085165114634.dkr.ecr.us-east-2.amazonaws.com/greenroom-web-dev:latest

# Push to ECR
docker push 085165114634.dkr.ecr.us-east-2.amazonaws.com/greenroom-web-dev:latest

**Note**: Each Dockerfile copies the corresponding .env file (.env.dev, .env.staging) and builds the dist with those variables.

## Building Rails API for Different Environments

The Rails API also uses a common Dockerfile with environment-specific inheritance:

### Build Order (Required):

1. **Build common base image first**:
   ```bash
   docker build -f services/api/Dockerfile.common -t api-common:latest services/api/
   ```

2. **Build development image**:
   ```bash
   docker build -f services/api/Dockerfile.dev --build-arg ENV_FILE=.env.dev -t api:dev services/api/
   ```

3. **Build staging image**:
   ```bash
   docker build -f services/api/Dockerfile.staging --build-arg ENV_FILE=.env.staging -t api:staging services/api/
   ```

4. **Build production image**:
   ```bash
   docker build -f services/api/Dockerfile.production --build-arg ENV_FILE=.env.production -t api:production services/api/
   ```

### API Dockerfile Structure:
- `Dockerfile.common` - Contains all shared build logic for Rails 8
- `Dockerfile.dev` - Inherits from common, sets `RAILS_ENV=docker_dev`
- `Dockerfile.staging` - Inherits from common, sets `RAILS_ENV=staging`
- `Dockerfile.production` - Inherits from common, sets `RAILS_ENV=production`
- `Dockerfile` - Original production Dockerfile (unchanged)

### Environment Files:
- `.env.dev` - Development configuration
- `.env.staging` - Staging configuration
- `.env.production` - Production configuration

**Note**: The API common base image must be built first as dev/staging/production images inherit from it.

## ECR Build and Push Commands

To build and push images to AWS ECR:

### Client Portal
```bash
# Navigate to client-portal directory
cd apps/client-portal

# Build the image
docker build -t greenroom-web-dev .

# Tag for ECR
docker tag greenroom-web-dev:latest 085165114634.dkr.ecr.us-east-2.amazonaws.com/greenroom-web-dev:latest

# Login to ECR (run this first if not already authenticated)
aws ecr get-login-password --region us-east-2 | docker login --username AWS --password-stdin 085165114634.dkr.ecr.us-east-2.amazonaws.com

# Push to ECR
docker push 085165114634.dkr.ecr.us-east-2.amazonaws.com/greenroom-web-dev:latest
```

## Production Notes

This setup is configured for development. For production deployment:
- Update environment variables
- Configure proper SSL certificates
- Use production-ready database settings
- Review security configurations

## Useful Aliases

The Rails container includes helpful aliases:
- `be` - bundle exec
- `bi` - bundle install  
- `logs` - tail -f log/docker_dev.log
- `debug` - be rdbg -a