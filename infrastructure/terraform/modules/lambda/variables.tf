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

variable "aws_region" {
  description = "AWS region"
  type        = string
}

variable "common_tags" {
  description = "Common tags to be applied to all resources"
  type        = map(string)
  default     = {}
}

variable "functions" {
  description = "Map of Lambda functions to create"
  type        = map(object({
    handler              = string
    runtime              = string
    description          = optional(string)
    timeout              = optional(number)
    memory_size          = optional(number)
    filename             = optional(string)
    s3_bucket            = optional(string)
    s3_key               = optional(string)
    s3_object_version    = optional(string)
    environment_variables = optional(map(string))
    vpc_subnet_ids       = optional(list(string))
    vpc_security_group_ids = optional(list(string))
    dead_letter_target_arn = optional(string)
    tracing_mode         = optional(string)
    policy_attachments   = optional(list(string))
    custom_policies      = optional(map(string))
    permissions          = optional(list(object({
      statement_id = string
      principal    = string
      source_arn   = optional(string)
    })))
  }))

  validation {
    condition     = length(var.functions) > 0
    error_message = "At least one Lambda function must be defined in the functions map. Empty function maps are not allowed."
  }
}

variable "log_retention_days" {
  description = "CloudWatch log retention period in days"
  type        = number
  default     = 7
}

variable "layer_arns" {
  description = "Map of Lambda layer ARNs to attach to functions"
  type        = map(list(string))
  default     = {}
}