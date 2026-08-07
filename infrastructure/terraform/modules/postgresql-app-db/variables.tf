# ==============================================================================
# PostgreSQL Application Database Module Variables
# ==============================================================================

variable "environment" {
  description = "Environment name (dev, staging, production)"
  type        = string
}

variable "project_name" {
  description = "Name of the project"
  type        = string
}

variable "organization" {
  description = "Organization name"
  type        = string
}

variable "common_tags" {
  description = "Common tags to be applied to all resources"
  type        = map(string)
  default     = {}
}

# ==============================================================================
# Application Configuration
# ==============================================================================

variable "app_name" {
  description = "Name of the application (e.g., 'api', 'web', 'worker')"
  type        = string
}

variable "app_database_name" {
  description = "Name of the application database to create"
  type        = string
}

variable "app_user_name" {
  description = "Name of the application database user to create"
  type        = string
}

# ==============================================================================
# RDS Configuration
# ==============================================================================

variable "db_host" {
  description = "RDS instance hostname/address"
  type        = string
}

variable "db_port" {
  description = "RDS instance port"
  type        = number
  default     = 5432
}

variable "master_database_name" {
  description = "Master database name to connect to for administration"
  type        = string
  default     = "greenroom"
}

variable "master_secret_arn" {
  description = "ARN of the AWS Secrets Manager secret containing master database credentials"
  type        = string
}

# ==============================================================================
# Optional Configuration
# ==============================================================================

variable "enable_extensions" {
  description = "List of PostgreSQL extensions to enable for the application database"
  type        = list(string)
  default     = ["uuid-ossp", "citext", "pgcrypto"]
}

variable "rotation_lambda_arn" {
  description = "ARN of Lambda function for automatic password rotation (optional)"
  type        = string
  default     = null
}