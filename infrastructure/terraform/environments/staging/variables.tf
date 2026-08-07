# AWS and Network Configuration
variable "aws_region" {
  description = "AWS region for development environment"
  type        = string
  default     = "us-east-2"
}

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "enable_nat_gateway" {
  description = "Enable NAT Gateway for private subnets"
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "Use a single NAT Gateway for all private subnets"
  type        = bool
  default     = true
}

# DNS Configuration
variable "public_domain_name" {
  description = "Public domain name for the hosted zone"
  type        = string
  default     = "greenroom-dev.tabletoplabs.studio"
}

variable "private_domain_name" {
  description = "Private domain name for the hosted zone"
  type        = string
  default     = "greenroom-dev.internal"
}

variable "create_public_zone" {
  description = "Whether to create the public hosted zone"
  type        = bool
  default     = true
}

variable "create_private_zone" {
  description = "Whether to create the private hosted zone"
  type        = bool
  default     = true
}

variable "dns_force_destroy" {
  description = "Allow destruction of hosted zones (useful for dev)"
  type        = bool
  default     = true # Enabled for dev environment
}

variable "public_record_ttl" {
  description = "TTL for public DNS records"
  type        = number
  default     = 300
}

variable "private_record_ttl" {
  description = "TTL for private DNS records"
  type        = number
  default     = 60
}

variable "create_ssl_certificate" {
  description = "Whether to create SSL certificate for the public domain"
  type        = bool
  default     = true
}

# RDS Configuration (minimal for dev)
variable "db_instance_class" {
  description = "RDS instance class for development"
  type        = string
  default     = "db.t4g.micro" # Smallest instance for cost optimization
}

variable "db_allocated_storage" {
  description = "Allocated storage in GB"
  type        = number
  default     = 20 # Minimal storage for dev
}

variable "db_max_allocated_storage" {
  description = "Maximum allocated storage for autoscaling in GB"
  type        = number
  default     = 100
}

variable "db_backup_retention_period" {
  description = "Backup retention period in days"
  type        = number
  default     = 1 # Minimal backup retention for dev
}

variable "db_deletion_protection" {
  description = "Enable deletion protection"
  type        = bool
  default     = false # Disabled for dev environment
}

variable "db_skip_final_snapshot" {
  description = "Skip final snapshot when destroying"
  type        = bool
  default     = true # Skip for dev environment
}

variable "db_performance_insights_retention_period" {
  description = "Performance Insights retention period in days"
  type        = number
  default     = 7 # Valid values are 7 (free) or 731 (paid)
}

# Load Balancer Configuration
variable "enable_load_balancer" {
  description = "Enable Application Load Balancer"
  type        = bool
  default     = true
}

variable "app_port" {
  description = "Port that the frontend application listens on"
  type        = number
  default     = 3000
}

variable "api_port" {
  description = "Port that the API application listens on"
  type        = number
  default     = 3000
}

variable "health_check_path" {
  description = "Health check path for the frontend application"
  type        = string
  default     = "/health"
}

variable "api_health_check_path" {
  description = "Health check path for the API application"
  type        = string
  default     = "/up"
}

# Application Configuration
variable "apps" {
  description = "List of application types to deploy (web, api, etc.)"
  type        = list(string)
  default     = ["web", "api"]
}

# ECR Configuration
variable "ecr_repository_key" {
  description = "ECR repository key to use for the main application (must match one of the apps in ECR module)"
  type        = string
  default     = "web"

  validation {
    condition     = can(regex("^[a-z0-9-_]+$", var.ecr_repository_key))
    error_message = "ECR repository key must contain only lowercase letters, numbers, hyphens, and underscores."
  }

  validation {
    condition     = contains(["web", "api"], var.ecr_repository_key)
    error_message = "ECR repository key must be one of: web, api. Provided: ${var.ecr_repository_key}"
  }
}

variable "ecr_image_tag_mutability" {
  description = "Image tag mutability setting for the repository"
  type        = string
  default     = "MUTABLE"
}

variable "ecr_scan_on_push" {
  description = "Enable vulnerability scanning on image push"
  type        = bool
  default     = true
}

variable "ecr_max_image_count" {
  description = "Maximum number of images to keep in the repository"
  type        = number
  default     = 10 # Lower for dev environment
}

# ElastiCache Configuration (Valkey)
variable "cache_engine_version" {
  description = "Valkey engine version"
  type        = string
  default     = "7.2"
}

variable "cache_family" {
  description = "ElastiCache parameter group family"
  type        = string
  default     = "valkey7"
}

variable "cache_node_type" {
  description = "Instance type for ElastiCache nodes"
  type        = string
  default     = "cache.t4g.micro" # Smallest for dev
}

variable "cache_port" {
  description = "Port for ElastiCache cluster"
  type        = number
  default     = 6379
}

variable "cache_num_nodes" {
  description = "Number of cache nodes"
  type        = number
  default     = 1 # Single node for dev
}

variable "cache_at_rest_encryption_enabled" {
  description = "Enable encryption at rest for ElastiCache"
  type        = bool
  default     = true
}

variable "cache_transit_encryption_enabled" {
  description = "Enable encryption in transit for ElastiCache"
  type        = bool
  default     = false # Disabled for simplicity in dev
}

variable "cache_snapshot_retention_limit" {
  description = "Number of days for which ElastiCache retains automatic snapshots"
  type        = number
  default     = 1 # Minimal for dev
}

variable "cache_snapshot_window" {
  description = "Daily time range for ElastiCache snapshots"
  type        = string
  default     = "03:00-05:00"
}

variable "cache_maintenance_window" {
  description = "Weekly time range for ElastiCache maintenance"
  type        = string
  default     = "sun:05:00-sun:07:00"
}

variable "cache_auto_minor_version_upgrade" {
  description = "Enable automatic minor version upgrades"
  type        = bool
  default     = true
}

# ECS Configuration
variable "ecs_cpu" {
  description = "CPU units for the ECS task"
  type        = number
  default     = 256 # Minimal for dev
}

variable "ecs_memory" {
  description = "Memory (MB) for the ECS task"
  type        = number
  default     = 512 # Minimal for dev
}

variable "ecs_desired_count" {
  description = "Desired number of ECS tasks"
  type        = number
  default     = 1 # Single instance for dev
}

variable "ecs_min_capacity" {
  description = "Minimum number of ECS tasks"
  type        = number
  default     = 1
}

variable "ecs_max_capacity" {
  description = "Maximum number of ECS tasks"
  type        = number
  default     = 3 # Limited scaling for dev
}

variable "container_image" {
  description = "Docker image for the application container (will default to ECR repository if not specified)"
  type        = string
  default     = null
}

variable "container_name" {
  description = "Name of the container"
  type        = string
  default     = "greenroom-app"
}

variable "environment_variables" {
  description = "Environment variables for the container"
  type        = map(string)
  default = {
    NODE_ENV  = "development"
    LOG_LEVEL = "debug"
  }
}

variable "secrets" {
  description = "Secrets from AWS Secrets Manager for the container"
  type        = map(string)
  default     = {}
}

variable "health_check_grace_period_seconds" {
  description = "Grace period for health checks"
  type        = number
  default     = 60
}

variable "enable_container_insights" {
  description = "Enable CloudWatch Container Insights for the cluster"
  type        = bool
  default     = true
}

variable "log_retention_days" {
  description = "CloudWatch log retention period in days"
  type        = number
  default     = 7
}

variable "enable_ecs_exec" {
  description = "Enable ECS Exec for debugging and troubleshooting (dev environment only)"
  type        = bool
  default     = true
}

# Cognito Configuration
variable "cognito_password_minimum_length" {
  description = "Minimum length for user passwords"
  type        = number
  default     = 8
}

variable "cognito_password_require_lowercase" {
  description = "Require lowercase letters in passwords"
  type        = bool
  default     = true
}

variable "cognito_password_require_numbers" {
  description = "Require numbers in passwords"
  type        = bool
  default     = true
}

variable "cognito_password_require_symbols" {
  description = "Require symbols in passwords"
  type        = bool
  default     = false
}

variable "cognito_password_require_uppercase" {
  description = "Require uppercase letters in passwords"
  type        = bool
  default     = true
}

variable "cognito_temporary_password_validity_days" {
  description = "Number of days temporary passwords are valid"
  type        = number
  default     = 7
}

variable "cognito_mfa_configuration" {
  description = "MFA configuration (OFF, ON, OPTIONAL)"
  type        = string
  default     = "OFF" # Disabled for dev simplicity
}

variable "cognito_advanced_security_mode" {
  description = "Advanced security mode (OFF, AUDIT, ENFORCED)"
  type        = string
  default     = "AUDIT"
}

variable "cognito_refresh_token_validity_days" {
  description = "Refresh token validity in days"
  type        = number
  default     = 30
}

variable "cognito_access_token_validity_hours" {
  description = "Access token validity in hours"
  type        = number
  default     = 1
}

variable "cognito_id_token_validity_hours" {
  description = "ID token validity in hours"
  type        = number
  default     = 1
}

variable "cognito_callback_urls" {
  description = "List of allowed callback URLs"
  type        = list(string)
  default     = []
}

variable "cognito_logout_urls" {
  description = "List of allowed logout URLs"
  type        = list(string)
  default     = []
}

variable "cognito_create_domain" {
  description = "Whether to create a Cognito domain"
  type        = bool
  default     = true
}

variable "cognito_domain_name" {
  description = "Custom domain name for Cognito"
  type        = string
  default     = null
}

variable "cognito_create_identity_pool" {
  description = "Whether to create Cognito Identity Pool"
  type        = bool
  default     = false
}

variable "cognito_allow_unauthenticated_identities" {
  description = "Whether to allow unauthenticated identities"
  type        = bool
  default     = false
}

variable "cognito_custom_attributes" {
  description = "List of custom user attributes"
  type = list(object({
    name           = string
    type           = string
    required       = optional(bool, false)
    mutable        = optional(bool, true)
    developer_only = optional(bool, false)
    min_length     = optional(number)
    max_length     = optional(number)
    min_value      = optional(number)
    max_value      = optional(number)
  }))
  default = []
}

# SES Configuration
variable "enable_ses" {
  description = "Enable SES for email sending"
  type        = bool
  default     = true
}

variable "ses_domain_name" {
  description = "Domain name for SES configuration"
  type        = string
  default     = "greenroom-dev.tabletoplabs.studio"
}

variable "ses_create_mx_record" {
  description = "Whether to create MX record for receiving emails"
  type        = bool
  default     = true
}

variable "ses_create_spf_record" {
  description = "Whether to create SPF records"
  type        = bool
  default     = true
}

variable "ses_create_dmarc_record" {
  description = "Whether to create DMARC record"
  type        = bool
  default     = true
}

variable "ses_dmarc_policy" {
  description = "DMARC policy string"
  type        = string
  default     = "v=DMARC1; p=quarantine; rua=mailto:dmarc@greenroom-dev.tabletoplabs.studio; ruf=mailto:dmarc@greenroom-dev.tabletoplabs.studio; sp=quarantine; adkim=r; aspf=r;"
}

variable "ses_dns_ttl" {
  description = "TTL for SES DNS records"
  type        = number
  default     = 300
}

# SES Monitoring Variables
variable "ses_enable_event_publishing" {
  description = "Enable SES event publishing for monitoring"
  type        = bool
  default     = true
}

variable "ses_enable_cloudwatch_events" {
  description = "Enable CloudWatch event publishing for SES"
  type        = bool
  default     = true
}

variable "ses_enable_sns_notifications" {
  description = "Enable SNS notifications for SES events"
  type        = bool
  default     = true
}

variable "ses_notification_email" {
  description = "Email address for SES event notifications"
  type        = string
  default     = ""
}

variable "ses_cloudwatch_log_retention_days" {
  description = "CloudWatch log retention period in days for SES events"
  type        = number
  default     = 30
}

variable "ses_create_dashboard" {
  description = "Create CloudWatch dashboard for SES monitoring"
  type        = bool
  default     = true
}

variable "ses_event_types" {
  description = "List of SES event types to track"
  type        = list(string)
  default = [
    "send",
    "delivery",
    "bounce",
    "complaint",
    "reject",
    "open",
    "click",
    "renderingFailure"
  ]
}
variable "enable_lambda_triggers" {
  description = "Enable Lambda triggers for Cognito"
  type        = bool
  default     = true
}
variable "lambda_triggers" {
  description = "Map of Lambda triggers for Cognito"
  type        = map(string)
  default     = {}
}

# ==============================================================================
# VPN Configuration
# ==============================================================================

variable "enable_vpn" {
  description = "Enable VPN server deployment"
  type        = bool
  default     = false
}

variable "vpn_instance_type" {
  description = "EC2 instance type for VPN server"
  type        = string
  default     = "t4g.micro"
}

variable "vpn_root_volume_size" {
  description = "Root volume size for VPN server in GB"
  type        = number
  default     = 20
}

variable "vpn_openvpn_port" {
  description = "Port for OpenVPN server (non-standard port recommended)"
  type        = number
  default     = 1443
}

variable "vpn_openvpn_protocol" {
  description = "Protocol for OpenVPN (udp or tcp)"
  type        = string
  default     = "udp"
}

variable "vpn_client_cidr" {
  description = "CIDR block for VPN clients (should match OpenVPN server configuration)"
  type        = string
  default     = "10.8.0.0/24"
}

variable "vpn_devops_group_name" {
  description = "Name of the existing DevOps IAM group to grant SSM access to VPN servers"
  type        = string
  default     = ""
}

variable "vpn_ssm_bucket_name" {
  description = "S3 bucket for SSM file transfers (optional)"
  type        = string
  default     = ""
}