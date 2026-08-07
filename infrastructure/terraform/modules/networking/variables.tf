variable "environment" {
  description = "Environment name (dev, staging, production)"
  type        = string
}

variable "aws_region" {
  description = "AWS region"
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

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
}

variable "availability_zones" {
  description = "List of availability zones to use"
  type        = list(string)
  default     = []
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for public subnets"
  type        = list(string)
  default     = []
}

variable "private_subnet_cidrs" {
  description = "CIDR blocks for private subnets"
  type        = list(string)
  default     = []
}

variable "database_subnet_cidrs" {
  description = "CIDR blocks for database subnets"
  type        = list(string)
  default     = []
}

variable "enable_nat_gateway" {
  description = "Enable NAT Gateway for private subnets"
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "Use a single NAT Gateway for all private subnets"
  type        = bool
  default     = false
}

variable "enable_dns_hostnames" {
  description = "Enable DNS hostnames in the VPC"
  type        = bool
  default     = true
}

variable "enable_dns_support" {
  description = "Enable DNS support in the VPC"
  type        = bool
  default     = true
}

# ALB Configuration
variable "enable_load_balancer" {
  description = "Enable Application Load Balancer"
  type        = bool
  default     = true
}

variable "enable_deletion_protection" {
  description = "Enable deletion protection for the load balancer"
  type        = bool
  default     = false
}

variable "ssl_domain" {
  description = "Domain for SSL certificate lookup (e.g., greenroom-dev.tabletoplabs.studio)"
  type        = string
  default     = ""
}

variable "ssl_certificate_arn" {
  description = "ARN of the SSL certificate for HTTPS listener"
  type        = string
  default     = null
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

# Subdomain Configuration
variable "frontend_subdomain" {
  description = "Subdomain for the frontend application"
  type        = string
  default     = "app.greenroom-dev.tabletoplabs.studio"
}

variable "api_subdomain" {
  description = "Subdomain for the API application"
  type        = string
  default     = "api.greenroom-dev.tabletoplabs.studio"
}

variable "target_group_name_suffix" {
  description = "Suffix for target group names (frontend or web)"
  type        = string
  default     = "frontend"
}