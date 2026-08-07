variable "username" {
  description = "The username for the IAM user"
  type        = string
}

variable "email" {
  description = "The email address for the IAM user"
  type        = string
}

variable "environments" {
  description = "List of environments the developer should have access to (dev, staging, prod, production)"
  type        = list(string)
  default     = ["dev"]  # Default to dev access only
  validation {
    condition     = alltrue([for env in var.environments : contains(["dev", "staging", "prod", "production"], env)])
    error_message = "Each environment must be one of: dev, staging, prod, production"
  }
}

variable "environment_permissions" {
  description = "Map of environment to permission level (devops or developer)"
  type        = map(string)
  default     = {}
  validation {
    condition = alltrue([
      for env, perm in var.environment_permissions :
      contains(["devops", "developer"], perm)
    ])
    error_message = "Permission level must be either 'devops' or 'developer'"
  }
}
