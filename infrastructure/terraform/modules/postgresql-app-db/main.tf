# ==============================================================================
# PostgreSQL Application Database Module
# ==============================================================================
# This module creates a logical database and application user within an existing
# PostgreSQL RDS instance, along with AWS Secrets Manager integration.

terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    postgresql = {
      source  = "cyrilgdn/postgresql"
      version = "~> 1.15"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.1"
    }
  }
}

locals {
  name_prefix = "${var.organization}-${var.project_name}-${var.environment}"

  # Secret name for application database credentials
  app_secret_name = "${local.name_prefix}-${var.app_name}-db-credentials"
}

# ==============================================================================
# Random password generation for application user
# ==============================================================================

resource "random_password" "app_user_password" {
  length  = 32
  special = true

  # Ensure the password is compatible with PostgreSQL
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

# ==============================================================================
# Data sources for existing RDS infrastructure
# ==============================================================================

# Get the master secret to connect to PostgreSQL
data "aws_secretsmanager_secret" "master_secret" {
  arn = var.master_secret_arn
}

data "aws_secretsmanager_secret_version" "master_secret" {
  secret_id = data.aws_secretsmanager_secret.master_secret.id
}

locals {
  master_credentials = jsondecode(data.aws_secretsmanager_secret_version.master_secret.secret_string)
}

# ==============================================================================
# PostgreSQL Provider Configuration
# ==============================================================================

provider "postgresql" {
  host            = var.db_host
  port            = var.db_port
  database        = var.master_database_name
  username        = local.master_credentials.username
  password        = local.master_credentials.password
  sslmode         = "require"
  connect_timeout = 15
  superuser       = false
}

# ==============================================================================
# PostgreSQL Database and User Creation
# ==============================================================================

# Create the application database
resource "postgresql_database" "app_database" {
  name              = var.app_database_name
  owner             = var.app_user_name
  template          = "template0"
  lc_collate        = "en_US.UTF-8"
  lc_ctype          = "en_US.UTF-8"
  connection_limit  = -1
  allow_connections = true

  depends_on = [postgresql_role.app_user]
}

# Create the application user
resource "postgresql_role" "app_user" {
  name                = var.app_user_name
  login               = true
  password            = random_password.app_user_password.result
  encrypted_password  = true

  # Basic role attributes
  create_database     = true
  create_role         = false
  inherit             = true
  replication         = false
  bypass_row_level_security = false

  # Connection settings
  connection_limit    = -1
  valid_until         = "infinity"
}

# Grant all privileges on the application database to the application user
resource "postgresql_grant" "app_user_database_privileges" {
  database    = postgresql_database.app_database.name
  role        = postgresql_role.app_user.name
  schema      = "public"
  object_type = "database"
  privileges  = ["ALL"]

  # Ignore drift when PostgreSQL expands ALL to individual privileges
  lifecycle {
    ignore_changes = [privileges]
  }
}

# Grant usage and create on public schema
resource "postgresql_grant" "app_user_schema_privileges" {
  database    = postgresql_database.app_database.name
  role        = postgresql_role.app_user.name
  schema      = "public"
  object_type = "schema"
  privileges  = ["USAGE", "CREATE"]
}

# Grant all privileges on all tables in public schema (for existing tables)
resource "postgresql_grant" "app_user_table_privileges" {
  database    = postgresql_database.app_database.name
  role        = postgresql_role.app_user.name
  schema      = "public"
  object_type = "table"
  privileges  = ["ALL"]

  # Ignore drift when PostgreSQL expands ALL to individual privileges
  lifecycle {
    ignore_changes = [privileges]
  }
}

# Grant all privileges on all sequences in public schema (for existing sequences)
resource "postgresql_grant" "app_user_sequence_privileges" {
  database    = postgresql_database.app_database.name
  role        = postgresql_role.app_user.name
  schema      = "public"
  object_type = "sequence"
  privileges  = ["ALL"]

  # Ignore drift when PostgreSQL expands ALL to individual privileges
  lifecycle {
    ignore_changes = [privileges]
  }
}

# Grant all privileges on all functions in public schema (for existing functions)
resource "postgresql_grant" "app_user_function_privileges" {
  database    = postgresql_database.app_database.name
  role        = postgresql_role.app_user.name
  schema      = "public"
  object_type = "function"
  privileges  = ["ALL"]

  # Ignore drift when PostgreSQL expands ALL to individual privileges
  lifecycle {
    ignore_changes = [privileges]
  }
}

# Set default privileges for future objects created by the app user
resource "postgresql_default_privileges" "app_user_default_table_privileges" {
  role        = postgresql_role.app_user.name
  database    = postgresql_database.app_database.name
  schema      = "public"
  owner       = postgresql_role.app_user.name
  object_type = "table"
  privileges  = ["ALL"]

  # Ignore drift when PostgreSQL expands ALL to individual privileges
  lifecycle {
    ignore_changes = [privileges]
  }
}

resource "postgresql_default_privileges" "app_user_default_sequence_privileges" {
  role        = postgresql_role.app_user.name
  database    = postgresql_database.app_database.name
  schema      = "public"
  owner       = postgresql_role.app_user.name
  object_type = "sequence"
  privileges  = ["ALL"]

  # Ignore drift when PostgreSQL expands ALL to individual privileges
  lifecycle {
    ignore_changes = [privileges]
  }
}

resource "postgresql_default_privileges" "app_user_default_function_privileges" {
  role        = postgresql_role.app_user.name
  database    = postgresql_database.app_database.name
  schema      = "public"
  owner       = postgresql_role.app_user.name
  object_type = "function"
  privileges  = ["ALL"]

  # Ignore drift when PostgreSQL expands ALL to individual privileges
  lifecycle {
    ignore_changes = [privileges]
  }
}

# Grant permission to create extensions (needed for Rails extensions like uuid-ossp, etc.)
resource "postgresql_grant" "app_user_extension_privileges" {
  database    = postgresql_database.app_database.name
  role        = postgresql_role.app_user.name
  object_type = "database"
  privileges  = ["CREATE"]

  # Ignore drift when PostgreSQL adds additional privileges like CONNECT, TEMPORARY
  lifecycle {
    ignore_changes = [privileges]
  }
}

# ==============================================================================
# PostgreSQL Extensions
# ==============================================================================

# Enable common PostgreSQL extensions needed for Rails applications
resource "postgresql_extension" "extensions" {
  for_each = toset(var.enable_extensions)

  name     = each.value
  database = postgresql_database.app_database.name
  schema   = "public"

  depends_on = [
    postgresql_database.app_database,
    postgresql_grant.app_user_extension_privileges
  ]
}

# ==============================================================================
# AWS Secrets Manager - Application Database Credentials
# ==============================================================================

resource "aws_secretsmanager_secret" "app_db_credentials" {
  name        = local.app_secret_name
  description = "Database credentials for ${var.app_name} application in ${var.environment} environment"

  # Enable automatic rotation if desired (can be configured later)
  # rotation_lambda_arn = var.rotation_lambda_arn
  # rotation_rules {
  #   automatically_after_days = 30
  # }

  tags = merge(var.common_tags, {
    Name        = local.app_secret_name
    Type        = "database-credentials"
    Application = var.app_name
    Environment = var.environment
  })
}

# Store the application database credentials in Secrets Manager
resource "aws_secretsmanager_secret_version" "app_db_credentials" {
  secret_id = aws_secretsmanager_secret.app_db_credentials.id

  secret_string = jsonencode({
    engine   = "postgres"
    host     = var.db_host
    port     = var.db_port
    dbname   = postgresql_database.app_database.name
    username = postgresql_role.app_user.name
    password = random_password.app_user_password.result

    # Additional fields for Rails and other frameworks
    database = postgresql_database.app_database.name

    # Connection URL format for convenience
    url = "postgresql://${postgresql_role.app_user.name}:${random_password.app_user_password.result}@${var.db_host}:${var.db_port}/${postgresql_database.app_database.name}?sslmode=require"
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}