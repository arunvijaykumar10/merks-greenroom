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

variable "name_suffix" {
  description = "Optional suffix to append to resource names for differentiation (e.g., 'web', 'api')"
  type        = string
  default     = ""
}

variable "aws_region" {
  description = "AWS region"
  type        = string
}

variable "common_tags" {
  description = "Common tags to be applied to all resources"
  type        = map(string)
  default     = {}
}

variable "vpc_id" {
  description = "VPC ID where ECS cluster will be deployed"
  type        = string
}

variable "private_subnet_ids" {
  description = "List of private subnet IDs for ECS tasks"
  type        = list(string)
}

variable "allowed_security_groups" {
  description = "List of security group IDs allowed to access ECS tasks"
  type        = list(string)
  default     = []
}

variable "vpn_client_cidr" {
  description = "CIDR block for VPN clients (set to null to disable VPN access)"
  type        = string
  default     = null
}

variable "vpn_security_group_id" {
  description = "Security group ID for the VPN server (set to null to disable VPN server access)"
  type        = string
  default     = null
}

variable "target_group_arns" {
  description = "Map of target group ARNs by app type"
  type        = map(string)
  default     = {}
}

# Backward compatibility
variable "target_group_arn" {
  description = "ARN of the load balancer target group (backward compatibility)"
  type        = string
  default     = null
}

variable "apps" {
  description = "List of app types to deploy"
  type        = list(string)
  default     = ["web", "api"]
}

variable "ecr_repository_name" {
  description = "Name of the ECR repository to grant access to"
  type        = string
  default     = null
}

variable "container_port" {
  description = "Port that the container listens on"
  type        = number
  default     = 3000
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

# Task Definition Configuration
variable "cpu" {
  description = "CPU units for the task (256, 512, 1024, 2048, 4096)"
  type        = number
  default     = 256

  validation {
    condition     = contains([256, 512, 1024, 2048, 4096], var.cpu)
    error_message = "CPU must be one of: 256, 512, 1024, 2048, 4096."
  }
}

variable "memory" {
  description = "Memory (MB) for the task"
  type        = number
  default     = 512

  validation {
    condition     = var.memory >= 512 && var.memory <= 30720
    error_message = "Memory must be between 512 and 30720 MB."
  }
}

variable "desired_count" {
  description = "Desired number of tasks"
  type        = number
  default     = 1
}

variable "min_capacity" {
  description = "Minimum number of tasks"
  type        = number
  default     = 1
}

variable "max_capacity" {
  description = "Maximum number of tasks"
  type        = number
  default     = 10
}

# Application Configuration
variable "container_image" {
  description = "Docker image for the application container"
  type        = string
  default     = "nginx:latest" # Default placeholder image
}

variable "container_name" {
  description = "Name of the container"
  type        = string
  default     = "app"
}

variable "environment_variables" {
  description = "Environment variables for the container"
  type        = map(string)
  default     = {}
}

variable "secrets" {
  description = "Secrets from AWS Secrets Manager for the container"
  type        = map(string)
  default     = {}
}

# Health Check Configuration
variable "health_check_path" {
  description = "Health check path for the application"
  type        = string
  default     = "/health"
}

variable "health_check_grace_period_seconds" {
  description = "Grace period for health checks"
  type        = number
  default     = 60
}

# ECS Exec Configuration
variable "enable_execute_command" {
  description = "Enable ECS Exec for debugging and troubleshooting"
  type        = bool
  default     = false
}

variable "external_api_security_group_id" {
  description = "External security group ID for API tasks (optional - if provided, module won't create its own)"
  type        = string
  default     = null
}

# S3 Configuration
variable "s3_uploads_bucket_name" {
  description = "Name of the S3 uploads bucket for the application"
  type        = string
  default     = null
}

# Command Override Configuration
variable "app_commands" {
  description = "Map of app types to their custom commands (overrides Dockerfile CMD)"
  type        = map(list(string))
  default     = {}
}

# Port Configuration per App Type
variable "app_ports" {
  description = "Map of app types to their container ports (set to null to disable port mappings)"
  type        = map(number)
  default     = {}
}

# External Cluster Configuration
variable "external_cluster_id" {
  description = "ID of an external ECS cluster to use"
  type        = string
}