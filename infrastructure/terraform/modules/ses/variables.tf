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

variable "domain_name" {
  description = "Domain name for SES configuration"
  type        = string
}

variable "route53_zone_id" {
  description = "Route53 hosted zone ID for DNS records"
  type        = string
}

variable "dns_ttl" {
  description = "TTL for DNS records"
  type        = number
  default     = 300
}

variable "create_mx_record" {
  description = "Whether to create MX record for receiving emails"
  type        = bool
  default     = false
}

variable "create_spf_record" {
  description = "Whether to create SPF records"
  type        = bool
  default     = true
}

variable "create_dmarc_record" {
  description = "Whether to create DMARC record"
  type        = bool
  default     = true
}

variable "dmarc_policy" {
  description = "DMARC policy string"
  type        = string
  default     = "v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; ruf=mailto:dmarc@yourdomain.com; sp=quarantine; adkim=r; aspf=r;"
}

# Event Publishing Variables
variable "enable_event_publishing" {
  description = "Enable SES event publishing for monitoring"
  type        = bool
  default     = true
}

variable "enable_cloudwatch_events" {
  description = "Enable CloudWatch event publishing"
  type        = bool
  default     = true
}

variable "enable_sns_notifications" {
  description = "Enable SNS notifications for email events"
  type        = bool
  default     = true
}

variable "notification_email" {
  description = "Email address for SES event notifications"
  type        = string
  default     = ""
}

variable "cloudwatch_log_retention_days" {
  description = "CloudWatch log retention period in days"
  type        = number
  default     = 30
}

variable "event_types" {
  description = "List of SES event types to track"
  type        = list(string)
  default     = [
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

variable "create_dashboard" {
  description = "Create CloudWatch dashboard for SES monitoring"
  type        = bool
  default     = true
}