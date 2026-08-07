variable "email" {
  description = "Developer's email address"
  type        = string
  default     = "santhosh@drylogics.com"
}

variable "username" {
  description = "Developer's username"
  type        = string
  default     = "santhosh"
}

variable "environments" {
  description = "List of environments the developer should have access to"
  type        = list(string)
  default     = ["dev", "staging", "production"]  # Access to all environments

  validation {
    condition     = alltrue([for env in var.environments : contains(["dev", "staging", "prod", "production"], env)])
    error_message = "Environments must be one of: dev, staging, prod, production"
  }
}

variable "environment_permissions" {
  description = "Map of environment to permission level (devops or developer)"
  type        = map(string)
  default = {
    dev = "devops"        # DevOps permissions in dev (can run Terraform)
    staging = "developer" # Regular developer permissions in staging
    production = "developer" # Regular developer permissions in production
  }
  validation {
    condition = alltrue([
      for env, perm in var.environment_permissions :
      contains(["devops", "developer"], perm)
    ])
    error_message = "Permission level must be either 'devops' or 'developer'"
  }
}
