# PostgreSQL Application Databases & Secrets Management

This document describes the complete solution for creating application-specific PostgreSQL databases with secure credentials management for the Greenroom project.

## Overview

We've implemented a comprehensive PostgreSQL application database solution that provides:

1. **Logical Database Separation**: Each application (API, workers, etc.) gets its own dedicated database within the existing RDS PostgreSQL instance
2. **Secure User Management**: Application-specific database users with minimal required privileges
3. **AWS Secrets Manager Integration**: Automatic credential management and secure storage
4. **ECS Integration**: Seamless integration with ECS tasks and environment variables
5. **Rails Compatibility**: Full support for Rails database operations including `db:setup`, migrations, and extensions

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         RDS PostgreSQL Instance                          │
│                                                                           │
│  ┌─────────────────┐                                                     │
│  │   Master DB     │  ┌─────────────────────────────────────────────────┤
│  │   "greenroom"   │  │          Application Databases                  │
│  │                 │  │                                                 │
│  │ Master User     │  │  ┌─────────────────┐  ┌─────────────────────┐   │
│  │ (AWS Managed)   │  │  │ greenroom_api_  │  │ greenroom_worker_   │   │
│  │                 │  │  │ dev/staging/    │  │ dev/staging/        │   │
│  │                 │  │  │ production      │  │ production          │   │
│  │                 │  │  │                 │  │                     │   │
│  │                 │  │  │ App User        │  │ App User            │   │
│  │                 │  │  │ Full Privileges │  │ Full Privileges     │   │
│  └─────────────────┘  │  │ on this DB only │  │ on this DB only     │   │
│                       │  └─────────────────┘  └─────────────────────┘   │
│                       └─────────────────────────────────────────────────┤
└─────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        AWS Secrets Manager                               │
│                                                                           │
│ ┌─────────────────────────────────────────────────────────────────────┐ │
│ │ ttl-greenroom-dev-api-db-credentials                                │ │
│ │ ttl-greenroom-staging-api-db-credentials                            │ │
│ │ ttl-greenroom-production-api-db-credentials                         │ │
│ │                                                                     │ │
│ │ Each contains:                                                      │ │
│ │ • host, port, database, username, password                         │ │
│ │ • CONNECTION_URL for Rails                                          │ │
│ │ • JSON format for easy consumption                                  │ │
│ └─────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           ECS Tasks                                      │
│                                                                           │
│ ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────┐   │
│ │   API Service   │  │ Background      │  │   Database Migrations   │   │
│ │                 │  │ Workers         │  │                         │   │
│ │ DATABASE_URL    │  │                 │  │ DATABASE_URL            │   │
│ │ (from secret)   │  │ DATABASE_URL    │  │ (from secret)           │   │
│ │                 │  │ (from secret)   │  │                         │   │
│ └─────────────────┘  └─────────────────┘  └─────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

## What's Been Implemented

### 1. PostgreSQL Application Database Module

**Location**: `infrastructure/terraform/modules/postgresql-app-db/`

A reusable Terraform module that:

- Creates logical databases within existing RDS PostgreSQL instances
- Creates dedicated database users with proper permissions
- Generates secure passwords and stores them in AWS Secrets Manager
- Enables PostgreSQL extensions needed for Rails applications
- Provides full permissions for Rails operations (`db:setup`, `db:migrate`, etc.)

### 2. Environment Integration

**Environments**: Development and Staging (Production ready)

Added to both `dev` and `staging` environments:

- API database setup with dedicated credentials
- Automatic secret creation and management
- Integration with existing ECS and networking infrastructure

### 3. ECS Permissions Update

**Updated**: `infrastructure/terraform/modules/ecs/main.tf`

Enhanced ECS task IAM policies to include:

- Access to RDS master credentials
- Access to application-specific database credentials
- Pattern-based secret access for scalability

### 4. Comprehensive Documentation

- Module documentation with usage examples
- Architecture diagrams and security considerations
- Integration guides for ECS and Rails applications

## Current Implementation

### Development Environment

```hcl
# Creates: greenroom_api_dev database
# User: greenroom_api_user
# Secret: ttl-greenroom-dev-api-db-credentials
module "api_database" {
  source = "../../modules/postgresql-app-db"

  environment       = "dev"
  app_name          = "api"
  app_database_name = "greenroom_api_dev"
  app_user_name     = "greenroom_api_user"

  # ... other configuration
}
```

### Staging Environment

```hcl
# Creates: greenroom_api_staging database
# User: greenroom_api_user
# Secret: ttl-greenroom-staging-api-db-credentials
module "api_database" {
  source = "../../modules/postgresql-app-db"

  environment       = "staging"
  app_name          = "api"
  app_database_name = "greenroom_api_staging"
  app_user_name     = "greenroom_api_user"

  # ... other configuration
}
```

## How to Deploy

### 1. Development Environment

```bash
cd infrastructure/terraform/environments/dev
terraform init
terraform plan
terraform apply
```

### 2. Staging Environment

```bash
cd infrastructure/terraform/environments/staging
terraform init
terraform plan
terraform apply
```

### 3. Production Environment

When ready for production, add the same module configuration to:
`infrastructure/terraform/environments/production/main.tf`

## Using the Credentials

### In ECS Task Definitions

The ECS tasks already have permission to read the secrets. Configure your task definition:

```hcl
# Option 1: Use the full DATABASE_URL
secrets = {
  DATABASE_URL = module.api_database.secret_arn
}

# Option 2: Use individual fields
secrets = {
  DB_HOST     = "${module.api_database.secret_arn}:host::"
  DB_PORT     = "${module.api_database.secret_arn}:port::"
  DB_NAME     = "${module.api_database.secret_arn}:database::"
  DB_USERNAME = "${module.api_database.secret_arn}:username::"
  DB_PASSWORD = "${module.api_database.secret_arn}:password::"
}
```

### In Rails Applications

Your Rails `database.yml` can use environment variables:

```yaml
production:
  url: <%= ENV['DATABASE_URL'] %>
  pool: <%= ENV.fetch("RAILS_MAX_THREADS") { 5 } %>
```

Or individual components:

```yaml
production:
  adapter: postgresql
  host: <%= ENV['DB_HOST'] %>
  port: <%= ENV['DB_PORT'] %>
  database: <%= ENV['DB_NAME'] %>
  username: <%= ENV['DB_USERNAME'] %>
  password: <%= ENV['DB_PASSWORD'] %>
  pool: <%= ENV.fetch("RAILS_MAX_THREADS") { 5 } %>
  sslmode: require
```

### Manual Secret Access (for debugging)

```bash
# Get the secret value
aws secretsmanager get-secret-value \
  --secret-id ttl-greenroom-dev-api-db-credentials \
  --query SecretString --output text | jq .

# Example output:
{
  "engine": "postgres",
  "host": "ttl-greenroom-dev-postgres.xxx.us-east-1.rds.amazonaws.com",
  "port": 5432,
  "dbname": "greenroom_api_dev",
  "database": "greenroom_api_dev",
  "username": "greenroom_api_user",
  "password": "generated-secure-password",
  "url": "postgresql://greenroom_api_user:password@host:5432/greenroom_api_dev?sslmode=require"
}
```

## Database Permissions

The application user has the following permissions on their dedicated database:

✅ **Full Database Operations**

- Create, drop, and modify tables
- Create, drop, and modify indexes
- Create, drop, and modify sequences
- Create, drop, and modify functions and procedures

✅ **Rails Operations Supported**

- `db:create` / `db:drop`
- `db:migrate` / `db:rollback`
- `db:seed`
- `db:structure:dump` / `db:structure:load`
- `db:schema:load`

✅ **Extension Management**

- Enable/disable PostgreSQL extensions
- Pre-enabled extensions: `uuid-ossp`, `citext`, `pgcrypto`, `hstore`

✅ **Security Boundaries**

- No access to other databases
- No access to system catalogs beyond read
- No superuser privileges
- No ability to create other users

## PostgreSQL Extensions

The following extensions are automatically enabled for Rails compatibility:

- **`uuid-ossp`**: UUID generation functions for Rails UUIDs
- **`citext`**: Case-insensitive text type for emails, usernames
- **`pgcrypto`**: Cryptographic functions for Rails encrypted attributes
- **`hstore`**: Key-value store within PostgreSQL for Rails store attributes

Additional extensions can be configured via the `enable_extensions` variable.

## Security Features

### Credential Security

- 32-character randomly generated passwords
- Stored encrypted in AWS Secrets Manager
- Automatic rotation capability (configurable)
- SSL/TLS enforced connections (`sslmode=require`)

### Access Control

- Application users restricted to their specific database only
- ECS tasks have minimal required permissions
- IAM policies follow least-privilege principle
- Network access controlled via security groups

### Monitoring & Compliance

- All secret access logged in CloudTrail
- Database connections logged in PostgreSQL logs
- CloudWatch integration for monitoring
- Performance Insights enabled for query analysis

## Scaling to Additional Applications

To add more applications (e.g., worker services, scheduled jobs):

```hcl
# Add to your environment's main.tf
module "worker_database" {
  source = "../../modules/postgresql-app-db"

  environment     = local.environment
  project_name    = module.shared.project_name
  organization    = module.shared.organization
  common_tags     = local.env_tags

  app_name          = "worker"
  app_database_name = "greenroom_worker_${local.environment}"
  app_user_name     = "greenroom_worker_user"

  db_host              = module.rds.db_instance_address
  db_port              = module.rds.db_instance_port
  master_database_name = module.rds.db_instance_name
  master_secret_arn    = module.rds.master_user_secret_arn

  depends_on = [module.rds]
}
```

## Next Steps

1. **Deploy to Development**: Test the new database setup in development environment
2. **Update Application Configuration**: Configure your Rails application to use the new credentials
3. **Deploy to Staging**: Roll out to staging environment for testing
4. **Production Deployment**: Deploy to production when ready
5. **Enable Monitoring**: Set up CloudWatch alarms for database and secret access
6. **Consider Rotation**: Enable automatic password rotation for production

## Troubleshooting

### Common Issues

1. **Permission Denied**: Check that ECS task role has access to the secret
2. **Connection Refused**: Verify security group rules allow ECS → RDS communication
3. **Authentication Failed**: Confirm the secret ARN and values are correct
4. **Extension Errors**: Ensure PostgreSQL version supports the required extensions

### Debug Commands

```bash
# Check ECS task role permissions
aws iam get-role-policy --role-name ttl-greenroom-dev-ecs-task-role --policy-name ttl-greenroom-dev-ecs-task-policy

# Test secret access from ECS task
aws secretsmanager get-secret-value --secret-id ttl-greenroom-dev-api-db-credentials

# Check PostgreSQL connection from ECS task
psql "postgresql://username:password@host:5432/database?sslmode=require" -c "\l"
```

This solution provides a robust, secure, and scalable foundation for managing PostgreSQL application databases across all environments.
