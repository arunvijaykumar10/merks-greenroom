# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Greenroom is a specialized payroll processing solution for theatrical productions built as a monorepo containing Ruby on Rails API services and React frontend applications.

## Key Commands

### Development Environment
```bash
# Start all services
docker-compose up

# Set up database (after containers start)
docker-compose exec api rails db:create db:migrate db:seed

# Install dependencies
cd apps/client-portal && pnpm install
cd services/api && bundle install
```

### Frontend Development (Client Portal)
```bash
cd apps/client-portal

# Development server
pnpm dev

# Build production
pnpm build

# Testing
pnpm test
pnpm test:watch

# Linting
pnpm lint
pnpm lint:fix

# Formatting
pnpm fm:check
pnpm fm:fix

# Fix all (lint + format)
pnpm fix:all

# TypeScript checking
pnpm tsc:watch
```

### Backend Development (Rails API)
```bash
cd services/api

# Start Rails server
bundle exec rails server

# Run tests
bundle exec rspec

# Run with coverage
bundle exec rspec --format documentation

# Database operations
bundle exec rails db:migrate
bundle exec rails db:seed
bundle exec rails db:rollback

# Start Sidekiq worker
bundle exec sidekiq -C config/sidekiq.yml

# Rails console
bundle exec rails console

# Code style/security
bundle exec rubocop
bundle exec brakeman
```

### Lambda Functions
```bash
# Build all Lambda functions
./scripts/lambda/build-all.sh

# Test Lambda functions
./scripts/lambda/test-functions.sh

# Deploy specific function
./scripts/lambda/deploy-function.sh lambdas/auth/pre-signup
```

## Architecture Overview

### Service Structure
- **Frontend Applications**: React Router v7 (Remix) apps in `apps/`
  - `client-portal/`: Client-facing portal with MUI components
  - Additional portals: `admin/`, `employee-portal/` (referenced in README)
- **Backend API**: Rails 8.0.2 API-only mode in `services/api/`
  - GraphQL Ruby for API queries
  - Sidekiq for background jobs
  - PostgreSQL with soft-delete (Discard gem)
- **Lambda Functions**: Serverless functions in `lambdas/` organized by category
- **Infrastructure**: Terraform IaC in `infrastructure/`

### Key Technologies
- **Backend**: Rails 8.0.2, GraphQL Ruby, Sidekiq, PostgreSQL, Redis/Valkey
- **Frontend**: React Router v7, MUI/MUI X, TypeScript, Vite
- **Infrastructure**: AWS (ECS/Fargate, RDS, ElastiCache, S3, Cognito)
- **Development**: Docker Compose, pnpm, mise for version management

### Database Models
Key models in `services/api/app/models/`:
- `UserProfile`: Core user data with soft-delete, email uniqueness
- `Organization`, `Account`: Multi-tenancy structure
- `OrganizationMember`, `AccountMember`: Role-based access

### Background Jobs
- Sidekiq configured in `config/sidekiq.yml`
- Jobs defined in `app/jobs/`
- Redis/Valkey for job queue and caching

### Development Services (docker-compose.yml)
- `db`: PostgreSQL 17.4 with logical replication
- `api`: Rails API server on port 3000
- `apisk`: Sidekiq worker process
- `valkey`: Redis-compatible cache/job queue on port 6379
- `proxy`: Traefik reverse proxy on port 80

## Development Patterns

### Frontend
- Uses MUI components with custom theming
- React Hook Form with Zod validation
- Vite for fast development builds
- TypeScript with strict checking
- ESLint + Prettier for code formatting

### Backend
- API-only Rails application
- Soft-delete pattern with Discard gem
- RSpec for testing with FactoryBot
- Rubocop for code style
- Brakeman for security scanning

### Lambda Functions
Each function follows consistent structure:
```
lambdas/category/function-name/
├── src/index.py          # Main handler
├── package.json          # Node.js metadata
├── requirements.txt      # Python dependencies
├── Dockerfile           # Container build
└── README.md           # Function docs
```

## Testing

### Frontend Tests
- Vitest for unit testing
- React Testing Library for component tests
- Coverage reports with `pnpm test:coverage`

### Backend Tests
- RSpec test suite
- FactoryBot for test data
- SimpleCov for coverage reporting
- Test database setup via Rails migrations

### Lambda Tests
- Function-specific tests in `tests/` directories
- Automated testing via `./scripts/lambda/test-functions.sh`

## Common Development Tasks

### Adding New Frontend Components
1. Follow MUI patterns in existing components
2. Use TypeScript interfaces for props
3. Implement responsive design patterns
4. Add tests with React Testing Library

### Adding New Rails Models
1. Generate migration: `rails generate migration CreateModelName`
2. Add model validations and associations
3. Include `Discard::Model` for soft-delete if needed
4. Add RSpec tests and FactoryBot factories

### Adding New Lambda Functions
1. Create function directory under appropriate category
2. Follow existing structure with `src/`, `package.json`, etc.
3. Add to Terraform modules for deployment
4. Test with `./scripts/lambda/test-functions.sh`

## Environment Configuration

### Local Development
- Environment variables in `.env` file
- Docker Compose handles service orchestration
- Database runs on localhost:5432
- API runs on localhost:3000
- Frontend dev server on localhost:3001+

### Version Management
- Uses `mise` for Ruby and Node.js versions
- `pnpm` for Node.js package management
- Ruby version specified in Gemfile
- Node version in package.json engines

## CI/CD Pipeline

### GitHub Actions Workflows

The project uses separate GitHub Actions workflows following best practices:

**`.github/workflows/ci.yml`**
- Triggers: All PRs and pushes to main/staging
- Runs frontend tests, linting, formatting for client-portal
- Runs backend tests with PostgreSQL and Valkey services
- Runs Lambda function tests with Python 3.11
- Optional SonarQube integration for coverage reporting

**`.github/workflows/terraform-dev.yml`**
- Triggers: Push to main with infrastructure changes
- Terraform format check, init, validate, plan, and apply for dev environment
- Uses separate AWS credentials for dev environment

**`.github/workflows/terraform-staging.yml`**
- Triggers: Push to staging with infrastructure changes
- Same as dev but requires staging environment approval
- Uses separate AWS credentials for staging environment

**`.github/workflows/deploy-frontend.yml`**
- Triggers: Push to main/staging with apps/ changes
- Builds React client-portal with Vite
- Deploys to S3 with CloudFront invalidation
- Environment-specific configuration via GitHub variables

**`.github/workflows/deploy-backend.yml`**
- Triggers: Push to main/staging with services/ changes
- Builds Docker images and pushes to ECR
- Deploys to ECS (API and Sidekiq services)
- Runs database migrations via ECS tasks
- Includes health checks and deployment verification

**`.github/workflows/deploy-lambdas.yml`**
- Triggers: Push to main/staging with lambdas/ changes
- Detects changed Lambda functions automatically
- Builds Python packages with dependencies
- Deploys to AWS Lambda with optional testing

### Required GitHub Secrets
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
- `STAGING_AWS_ACCESS_KEY_ID`, `STAGING_AWS_SECRET_ACCESS_KEY`
- `SONAR_TOKEN`, `SONAR_HOST_URL` (optional)

### Required GitHub Variables (per environment)
- `VITE_API_URL`, `S3_BUCKET_NAME`, `CLOUDFRONT_DISTRIBUTION_ID`
- `AWS_REGION`, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`
- `SUBNET_IDS`, `SECURITY_GROUP_ID`

## Infrastructure Notes

### AWS Services Used
- ECS/Fargate for containerized services
- RDS for PostgreSQL
- ElastiCache for Redis (separate instances)
- S3 for file storage
- Cognito for authentication
- Route53 for DNS management

### Deployment Pipeline
- Path-based workflow triggering (only runs when relevant files change)
- Environment matrix for dev/staging deployments
- Manual deployment options via workflow_dispatch
- Terraform for infrastructure management
- Environment-specific configurations in `infrastructure/terraform/environments/`