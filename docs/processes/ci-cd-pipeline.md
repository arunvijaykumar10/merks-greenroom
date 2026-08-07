# CI/CD Pipeline Setup

This document outlines the Continuous Integration and Continuous Deployment pipeline for the Greenroom project.

## Overview

Our CI/CD pipeline uses GitHub Actions with separate, focused workflows to automate testing, building, and deployment processes across different environments. The pipeline ensures code quality and provides a consistent deployment process following best practices for separation of concerns.

## Workflow Architecture

The CI/CD pipeline consists of separate GitHub Actions workflows organized by functionality:

```
.github/workflows/
├── ci.yml                    # Tests, linting, formatting, SonarQube
├── terraform-dev.yml         # Dev infrastructure (main branch)
├── terraform-staging.yml     # Staging infrastructure (staging branch)  
├── deploy-frontend.yml       # Frontend deployment to S3/CloudFront
├── deploy-backend.yml        # Backend services deployment to ECS
└── deploy-lambdas.yml        # Lambda functions deployment
```

## 1. Continuous Integration (`ci.yml`)

**Triggers**: All pull requests and pushes to main/staging branches

**Purpose**: Automated testing, linting, and code quality checks

### Frontend CI
- **Path-based execution**: Only runs when `apps/` directory changes
- **Node.js 20** with **pnpm 9** for package management
- **Quality checks**: Linting, formatting, TypeScript compilation
- **Testing**: Vitest unit tests
- **Coverage**: Optional SonarQube integration

```yaml
- name: Run linting
  run: pnpm run lint

- name: Check formatting  
  run: pnpm run fm:check

- name: TypeScript check
  run: pnpm run build

- name: Run tests
  run: pnpm run test
```

### Backend CI
- **Path-based execution**: Only runs when `services/` directory changes
- **Ruby 3.2** with bundler caching
- **Services**: PostgreSQL 17.4 and Valkey for testing
- **Quality checks**: Rubocop linting, Brakeman security scanning
- **Testing**: RSpec with documentation format
- **Coverage**: Optional SonarQube integration

```yaml
- name: Run Rubocop
  run: bundle exec rubocop

- name: Run Brakeman security scan
  run: bundle exec brakeman --no-pager

- name: Run tests
  run: bundle exec rspec --format documentation
```

### Lambda CI
- **Path-based execution**: Only runs when `lambdas/` directory changes
- **Python 3.11** for Lambda compatibility
- **Matrix strategy**: Tests multiple Lambda function categories
- **Quality checks**: flake8 linting, black formatting
- **Testing**: pytest with coverage reporting

## 2. Infrastructure Workflows

### Terraform Dev (`terraform-dev.yml`)
**Triggers**: Push to main branch with infrastructure changes

- **Format checking**: `terraform fmt -check`
- **Validation**: `terraform validate`  
- **Planning**: Creates execution plan
- **Auto-apply**: Applies changes on main branch
- **Outputs**: Infrastructure information in job summary

### Terraform Staging (`terraform-staging.yml`)
**Triggers**: Push to staging branch with infrastructure changes

- **Environment protection**: Requires staging environment approval
- **Separate credentials**: Uses staging-specific AWS credentials
- **Same process**: Format, validate, plan, apply workflow

## 3. Deployment Workflows

### Frontend Deployment (`deploy-frontend.yml`)
**Triggers**: Push to main/staging with `apps/` changes

**Features**:
- **Environment matrix**: Handles dev and staging deployments
- **Vite build**: Production-optimized React build
- **S3 deployment**: Sync with proper cache headers
- **CloudFront**: Automatic cache invalidation
- **Manual deployment**: `workflow_dispatch` support

```yaml
- name: Deploy to S3
  run: |
    aws s3 sync dist/ s3://${{ vars.S3_BUCKET_NAME }} --delete --cache-control "public, max-age=31536000" --exclude "index.html"
    aws s3 cp dist/index.html s3://${{ vars.S3_BUCKET_NAME }}/index.html --cache-control "public, max-age=0, must-revalidate"

- name: Invalidate CloudFront
  run: |
    aws cloudfront create-invalidation --distribution-id ${{ vars.CLOUDFRONT_DISTRIBUTION_ID }} --paths "/*"
```

### Backend Deployment (`deploy-backend.yml`)
**Triggers**: Push to main/staging with `services/` changes

**Features**:
- **Docker builds**: Builds and pushes to ECR
- **ECS deployment**: Updates both API and Sidekiq services
- **Database migrations**: Automated via ECS tasks
- **Health checks**: Verifies deployment success
- **Rollback capability**: ECS service stability waiting

```yaml
- name: Deploy API to ECS
  uses: aws-actions/amazon-ecs-deploy-task-definition@v1
  with:
    task-definition: ${{ steps.task-def-sidekiq.outputs.task-definition }}
    service: greenroom-api-service-${{ matrix.environment }}
    cluster: greenroom-cluster-${{ matrix.environment }}
    wait-for-service-stability: true

- name: Run database migrations
  run: |
    aws ecs run-task \
      --cluster greenroom-cluster-${{ matrix.environment }} \
      --task-definition greenroom-migrations-${{ matrix.environment }} \
      --overrides '{"containerOverrides":[{"name":"greenroom-migrations","command":["bundle","exec","rails","db:migrate"]}]}'
```

### Lambda Deployment (`deploy-lambdas.yml`)
**Triggers**: Push to main/staging with `lambdas/` changes

**Features**:
- **Change detection**: Automatically detects modified Lambda functions
- **Python packaging**: Builds deployment packages with dependencies
- **Individual deployment**: Deploys only changed functions
- **Testing**: Optional function testing with test payloads
- **Manual deployment**: Supports specific function deployment

```yaml
- name: Build Lambda function
  run: |
    mkdir -p build
    cp -r src/* build/
    if [ -f requirements.txt ]; then
      pip install -r requirements.txt -t build/
    fi
    cd build && zip -r ../lambda-${{ matrix.lambda-function }}.zip .

- name: Deploy Lambda function
  run: |
    aws lambda update-function-code \
      --function-name $FUNCTION_NAME \
      --zip-file fileb://lambda-${{ matrix.lambda-function }}.zip
```

## Key Features

### Path-Based Triggering
Workflows only execute when relevant files change, improving efficiency:
- `apps/**` → Frontend workflows
- `services/**` → Backend workflows  
- `lambdas/**` → Lambda workflows
- `infrastructure/**` → Terraform workflows

### Environment Management
- **Development**: Automatic deployment from `main` branch
- **Staging**: Automatic deployment from `staging` branch with approval
- **Matrix strategy**: Single workflows handle multiple environments

### Manual Deployment Support
All deployment workflows support `workflow_dispatch` for on-demand deployments:
- Environment selection via dropdown
- Specific Lambda function deployment
- Emergency deployment capabilities

## Configuration Requirements

### GitHub Secrets (Repository Level)
```bash
# AWS Credentials
AWS_ACCESS_KEY_ID              # General AWS access
AWS_SECRET_ACCESS_KEY          # General AWS secret
STAGING_AWS_ACCESS_KEY_ID      # Staging-specific access
STAGING_AWS_SECRET_ACCESS_KEY  # Staging-specific secret

# Code Quality (Optional)
SONAR_TOKEN                    # SonarQube authentication
SONAR_HOST_URL                 # SonarQube server URL
```

### GitHub Variables (Environment Level)
**Per Environment (dev, staging)**:
```bash
# Frontend Configuration
VITE_API_URL                   # API endpoint URL
S3_BUCKET_NAME                 # Frontend hosting bucket
CLOUDFRONT_DISTRIBUTION_ID     # CDN distribution

# AWS Configuration  
AWS_REGION                     # AWS region (default: us-east-1)
COGNITO_USER_POOL_ID          # Authentication pool
COGNITO_CLIENT_ID             # Authentication client

# Infrastructure
SUBNET_IDS                    # VPC subnet IDs (comma-separated)  
SECURITY_GROUP_ID             # ECS security group
```

### Environment Protection Rules
Configure in repository settings > Environments:

1. **staging**: 
   - Require manual approval for deployments
   - Restrict to staging branch
   - Required reviewers

2. **dev**: 
   - Allow automatic deployments
   - Restrict to main branch

## Monitoring and Observability

### Deployment Summaries
Each workflow provides detailed deployment summaries:
- Environment and service information
- Build artifacts and sizes
- Infrastructure changes
- Health check results

### Workflow Monitoring
Monitor deployments via:
- **GitHub Actions tab**: Real-time workflow execution
- **Environment deployments**: Environment-specific deployment history
- **Job summaries**: Detailed step-by-step results
- **Artifact uploads**: Terraform plans and build artifacts

### Error Handling
- **Health checks**: Verify successful deployments
- **Migration verification**: Ensure database changes succeed
- **Rollback capability**: ECS service stability checks
- **Proper exit codes**: Clear failure indication

## Best Practices Implemented

1. **Separation of Concerns**: Each workflow has a single responsibility
2. **Conditional Execution**: Path-based and environment-based triggering
3. **Security**: Environment-specific credentials and approval processes
4. **Efficiency**: Only run necessary workflows and jobs
5. **Observability**: Comprehensive logging and deployment summaries
6. **Flexibility**: Manual deployment options for emergency situations
7. **Reliability**: Health checks and verification steps

This pipeline architecture provides a robust, scalable, and maintainable CI/CD solution that grows with the project's needs while maintaining high code quality and deployment reliability.