# ==============================================================================
# Required Variables
# ==============================================================================

variable "environment" {
  description = "Environment name (e.g., dev, staging, production)"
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
  description = "Common tags to apply to all resources"
  type        = map(string)
  default     = {}
}

variable "vpc_id" {
  description = "VPC ID where the VPN server will be deployed"
  type        = string
}

variable "vpc_cidr" {
  description = "CIDR block of the VPC (for security group rules)"
  type        = string
}

variable "public_subnet_id" {
  description = "Public subnet ID where the VPN server will be deployed"
  type        = string
}

# ==============================================================================
# VPN Network Configuration
# ==============================================================================

variable "vpn_client_cidr" {
  description = "CIDR block for VPN clients (should match OpenVPN server configuration)"
  type        = string
  default     = "10.8.0.0/24"

  validation {
    condition     = can(cidrhost(var.vpn_client_cidr, 0))
    error_message = "VPN client CIDR must be a valid CIDR block."
  }
}

# ==============================================================================
# EC2 Configuration
# ==============================================================================

variable "instance_type" {
  description = "EC2 instance type for the VPN server"
  type        = string
  default     = "t4g.micro"

  validation {
    condition = can(regex("^t4g\\.", var.instance_type))
    error_message = "Instance type must be ARM-based (Graviton) - use t4g family instances."
  }
}

# ==============================================================================
# EBS Storage Configuration
# ==============================================================================

variable "root_volume_size" {
  description = "Size of the root EBS volume in GB"
  type        = number
  default     = 20
}

variable "root_volume_iops" {
  description = "IOPS for the root EBS volume (GP3)"
  type        = number
  default     = 3000
}

variable "root_volume_throughput" {
  description = "Throughput for the root EBS volume in MB/s (GP3)"
  type        = number
  default     = 125
}

# ==============================================================================
# VPN Configuration
# ==============================================================================

variable "openvpn_port" {
  description = "Port for OpenVPN server (non-standard port recommended for security)"
  type        = number
  default     = 1443

  validation {
    condition     = var.openvpn_port > 1023 && var.openvpn_port < 65536
    error_message = "OpenVPN port must be between 1024 and 65535."
  }
}

variable "openvpn_protocol" {
  description = "Protocol for OpenVPN (udp or tcp)"
  type        = string
  default     = "udp"

  validation {
    condition     = contains(["udp", "tcp"], var.openvpn_protocol)
    error_message = "OpenVPN protocol must be either 'udp' or 'tcp'."
  }
}

# ==============================================================================
# Access Control Configuration (SSM-based)
# ==============================================================================

variable "devops_group_name" {
  description = "Name of the existing DevOps IAM group to grant SSM access to VPN servers (leave empty to skip)"
  type        = string
  default     = ""

  validation {
    condition = can(regex("^$|^[a-zA-Z0-9+=,.@_-]+$", var.devops_group_name))
    error_message = "DevOps group name must be empty or a valid IAM group name containing only alphanumeric characters and +=,.@_- symbols."
  }
}

variable "ssm_bucket_name" {
  description = "S3 bucket for SSM file transfers (optional - for advanced SSM features)"
  type        = string
  default     = ""

  validation {
    condition = can(regex("^$|^[a-z0-9][a-z0-9.-]*[a-z0-9]$", var.ssm_bucket_name))
    error_message = "SSM bucket name must be empty or a valid S3 bucket name (lowercase, alphanumeric, dots, and hyphens only)."
  }
}

# Note: DNS configuration is handled by the Route53 module to avoid circular dependencies
# Note: Access is now managed through AWS SSM Session Manager instead of SSH keys