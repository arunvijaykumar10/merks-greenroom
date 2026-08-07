variable "aws_region" {
  description = "AWS region for production environment"
  type        = string
  default     = "us-east-1"
}

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.2.0.0/16"
}

variable "enable_nat_gateway" {
  description = "Enable NAT Gateway for private subnets"
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "Use a single NAT Gateway for all private subnets (false for HA)"
  type        = bool
  default     = false
}

# SES Configuration for Production
variable "enable_ses" {
  description = "Enable SES for email sending"
  type        = bool
  default     = true
}

variable "ses_domain_name" {
  description = "Domain name for SES configuration"
  type        = string
  default     = "greenroom.com"  # Replace with your production domain
}

variable "ses_create_mx_record" {
  description = "Whether to create MX record for receiving emails"
  type        = bool
  default     = true  # Enable for production if receiving emails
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
  description = "DMARC policy string for production"
  type        = string
  default     = "v=DMARC1; p=reject; rua=mailto:dmarc@greenroom.com; ruf=mailto:dmarc@greenroom.com; sp=reject; adkim=r; aspf=r;"
}

variable "ses_dns_ttl" {
  description = "TTL for SES DNS records"
  type        = number
  default     = 300
}