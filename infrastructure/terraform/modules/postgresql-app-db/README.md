# PostgreSQL Application Database Module

This Terraform module creates and manages application-specific PostgreSQL databases and users within an existing RDS PostgreSQL instance. It provides secure credential management through AWS Secrets Manager and sets up proper permissions for Rails applications including the ability to run `db:setup` and manage PostgreSQL extensions.

## Features

- ✅ **Logical Database Creation**: Creates a dedicated database within existing RDS PostgreSQL instance
- ✅ **Application User Management**: Creates a dedicated user with full privileges for the application database only
- ✅ **AWS Secrets Manager Integration**: Stores database credentials securely in AWS Secrets Manager
- ✅ **PostgreSQL Extensions**: Automatically enables common extensions needed for Rails applications
- ✅ **Rails Compatibility**: Provides permissions needed for `db:setup`, `db:migrate`, and other Rails operations
- ✅ **ECS Integration**: Automatically configured for use with ECS tasks and other AWS services

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    RDS PostgreSQL Instance                   │
│  ┌─────────────────┐    ┌─────────────────────────────────┐  │
│  │   Master DB     │    │     Application Database       │  │
│  │                 │    │                                 │  │
│  │ - postgres      │    │ - greenroom_api_dev             │  │
│  │ - Master User   │    │ - Application User              │  │
│  │   (AWS Managed) │    │ - Full DB Privileges            │  │
│  └─────────────────┘    │ - PostgreSQL Extensions        │  │
│                         └─────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────┐
│                 AWS Secrets Manager                          │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ Application Database Credentials                         │ │
│  │ - host, port, database, username, password              │ │
│  │ - Connection URL for Rails                              │ │
│  │ - JSON format for easy consumption                      │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────┐
│                      ECS Tasks                               │
│  - API Service                                              │
│  - Background Workers                                       │
│  - Database Migrations                                      │
└─────────────────────────────────────────────────────────────┘
```

## Usage

### Basic Usage

```hcl
module "api_database" {
  source = "../../modules/postgresql-app-db"

  # Environment configuration
  environment     = "production"
  project_name    = "greenroom"
  organization    = "ttl"
  common_tags     = local.common_tags

  # Application configuration
  app_name          = "api"
  app_database_name = "greenroom_api_production"
  app_user_name     = "greenroom_api_user"

  # RDS connection details
  db_host              = module.rds.db_instance_address
  db_port              = module.rds.db_instance_port
  master_database_name = module.rds.db_instance_name
  master_secret_arn    = module.rds.master_user_secret_arn

  # PostgreSQL extensions for Rails
  enable_extensions = ["uuid-ossp", "citext", "pgcrypto", "hstore"]

  depends_on = [module.rds]
}
```

### Advanced Configuration

```hcl
module "worker_database" {
  source = "../../modules/postgresql-app-db"

  # Environment configuration
  environment     = "production"
  project_name    = "greenroom"
  organization    = "ttl"
  common_tags     = local.common_tags

  # Application configuration
  app_name          = "worker"
  app_database_name = "greenroom_worker_production"
  app_user_name     = "greenroom_worker_user"

  # RDS connection details
  db_host              = module.rds.db_instance_address
  db_port              = module.rds.db_instance_port
  master_database_name = module.rds.db_instance_name
  master_secret_arn    = module.rds.master_user_secret_arn

  # Minimal extensions for worker service
  enable_extensions = ["uuid-ossp", "pgcrypto"]

  # Optional: Enable automatic password rotation
  # rotation_lambda_arn = module.password_rotation_lambda.arn

  depends_on = [module.rds]
}
```

## Inputs

| Name | Description | Type | Default | Required |
|------|-------------|------|---------|:--------:|
| `environment` | Environment name (dev, staging, production) | `string` | n/a | yes |
| `project_name` | Name of the project | `string` | n/a | yes |
| `organization` | Organization name | `string` | n/a | yes |
| `common_tags` | Common tags to be applied to all resources | `map(string)` | `{}` | no |
| `app_name` | Name of the application (e.g., 'api', 'web', 'worker') | `string` | n/a | yes |
| `app_database_name` | Name of the application database to create | `string` | n/a | yes |
| `app_user_name` | Name of the application database user to create | `string` | n/a | yes |
| `db_host` | RDS instance hostname/address | `string` | n/a | yes |
| `db_port` | RDS instance port | `number` | `5432` | no |
| `master_database_name` | Master database name to connect to for administration | `string` | `"greenroom"` | no |
| `master_secret_arn` | ARN of the AWS Secrets Manager secret containing master database credentials | `string` | n/a | yes |
| `enable_extensions` | List of PostgreSQL extensions to enable | `list(string)` | `["uuid-ossp", "citext", "pgcrypto"]` | no |
| `rotation_lambda_arn` | ARN of Lambda function for automatic password rotation | `string` | `null` | no |

## Outputs

| Name | Description |
|------|-------------|
| `database_name` | Name of the created application database |
| `database_owner` | Owner of the application database |
| `user_name` | Name of the application database user |
| `secret_arn` | ARN of the AWS Secrets Manager secret containing application database credentials |
| `secret_name` | Name of the AWS Secrets Manager secret containing application database credentials |
| `secret_id` | ID of the AWS Secrets Manager secret containing application database credentials |
| `connection_info` | Database connection information for application configuration |
| `secret_fields` | Field names available in the application database secret |

## Secret Format

The module stores credentials in AWS Secrets Manager in the following JSON format:

```json
{
  "engine": "postgres",
  "host": "rds-instance.region.rds.amazonaws.com",
  "port": 5432,
  "dbname": "greenroom_api_production",
  "database": "greenroom_api_production",
  "username": "greenroom_api_user",
  "password": "generated-secure-password",
  "url": "postgresql://greenroom_api_user:password@host:5432/greenroom_api_production?sslmode=require"
}
```

## PostgreSQL Extensions

The module supports enabling common PostgreSQL extensions needed for Rails applications:

- **`uuid-ossp`**: UUID generation functions
- **`citext`**: Case-insensitive text type
- **`pgcrypto`**: Cryptographic functions
- **`hstore`**: Key-value store within PostgreSQL
- **`ltree`**: Hierarchical tree-like structures
- **`pg_stat_statements`**: Query performance statistics
- **`pg_trgm`**: Trigram matching for text search

## Permissions

The application user receives the following permissions:

### Database Level

- `ALL` privileges on the application database
- `CREATE` privilege to enable extensions

### Schema Level (public schema)

- `USAGE` and `CREATE` privileges on public schema

### Object Level

- `ALL` privileges on tables, sequences, and functions
- Default privileges for future objects created by the user

### Rails Operations Supported

- ✅ `db:create` / `db:drop`
- ✅ `db:migrate` / `db:rollback`
- ✅ `db:seed`
- ✅ `db:structure:dump` / `db:structure:load`
- ✅ Extension management
- ✅ Index creation and management
- ✅ Table creation and modification

## Security

- Passwords are automatically generated with 32 characters including special characters
- All credentials are stored encrypted in AWS Secrets Manager
- Database connections use SSL/TLS encryption (`sslmode=require`)
- Application users are restricted to their specific database only
- ECS tasks have minimal required permissions to read secrets

## Integration with ECS

The module is designed to work seamlessly with ECS tasks. The ECS module already includes permissions to read application database secrets with the pattern:

```
arn:aws:secretsmanager:region:account:secret:org-project-env-*-db-credentials*
```

### Using in ECS Task Definition

```hcl
secrets = {
  DATABASE_URL = module.api_database.secret_arn
}
```

Or for individual fields:

```hcl
secrets = {
  DB_HOST     = "${module.api_database.secret_arn}:host::"
  DB_PORT     = "${module.api_database.secret_arn}:port::"
  DB_NAME     = "${module.api_database.secret_arn}:database::"
  DB_USERNAME = "${module.api_database.secret_arn}:username::"
  DB_PASSWORD = "${module.api_database.secret_arn}:password::"
}
```

## Requirements

| Name | Version |
|------|---------|
| terraform | >= 1.0 |
| aws | ~> 5.0 |
| postgresql | ~> 1.15 |
| random | ~> 3.1 |

## Dependencies

- Existing RDS PostgreSQL instance
- AWS Secrets Manager
- VPC with proper security groups for database access
- ECS task execution role with Secrets Manager permissions

## Best Practices

1. **Naming Convention**: Use consistent naming for databases and users across environments
2. **Extensions**: Only enable extensions that your application actually needs
3. **Password Rotation**: Consider enabling automatic password rotation for production environments
4. **Monitoring**: Monitor secret access patterns in CloudTrail
5. **Backups**: Ensure your RDS instance has proper backup configuration
6. **Testing**: Test database permissions thoroughly in development environments

## Troubleshooting

### Common Issues

1. **Connection Refused**: Check security group rules and network ACLs
2. **Authentication Failed**: Verify the master secret ARN is correct and accessible
3. **Extension Creation Failed**: Ensure the master user has SUPERUSER privileges
4. **Permission Denied**: Check that the application user has the correct grants

### Debugging

Enable detailed logging by setting the PostgreSQL provider's log level:

```hcl
provider "postgresql" {
  # ... other configuration
  sslmode = "require"
  expected_version = "17"
  superuser = false
}
```
