# ==============================================================================
# PostgreSQL Application Database Module Outputs
# ==============================================================================

output "database_name" {
  description = "Name of the created application database"
  value       = postgresql_database.app_database.name
}

output "database_owner" {
  description = "Owner of the application database"
  value       = postgresql_database.app_database.owner
}

output "user_name" {
  description = "Name of the application database user"
  value       = postgresql_role.app_user.name
  sensitive   = true
}

output "secret_arn" {
  description = "ARN of the AWS Secrets Manager secret containing application database credentials"
  value       = aws_secretsmanager_secret.app_db_credentials.arn
}

output "secret_name" {
  description = "Name of the AWS Secrets Manager secret containing application database credentials"
  value       = aws_secretsmanager_secret.app_db_credentials.name
}

output "secret_id" {
  description = "ID of the AWS Secrets Manager secret containing application database credentials"
  value       = aws_secretsmanager_secret.app_db_credentials.id
}

output "connection_info" {
  description = "Database connection information for application configuration"
  value = {
    host     = var.db_host
    port     = var.db_port
    database = postgresql_database.app_database.name
    username = postgresql_role.app_user.name
  }
  sensitive = true
}

output "secret_fields" {
  description = "Field names available in the application database secret"
  value = [
    "engine",
    "host",
    "port",
    "dbname",
    "database",
    "username",
    "password",
    "url"
  ]
}