# Developer IAM Setup Guide

This document provides comprehensive instructions for setting up and managing developer IAM accounts in the Greenroom infrastructure.

## Table of Contents

1. [Overview](#overview)
2. [IAM Architecture](#iam-architecture)
3. [Permission Levels](#permission-levels)
4. [Environment Access](#environment-access)
5. [Setup Scripts](#setup-scripts)
6. [Manual Configuration](#manual-configuration)
7. [Management Operations](#management-operations)
8. [Troubleshooting](#troubleshooting)

## Overview

The Greenroom infrastructure uses a role-based access control system with environment-specific IAM groups and roles. Each developer gets:

- An IAM user account
- Membership in environment-specific groups
- Role-based permissions (Developer or DevOps)
- Environment-specific access (dev, staging, production)

## IAM Architecture

### Group Structure

The system creates two types of groups per environment:

```
ttl-greenroom-{environment}-developer-group
ttl-greenroom-{environment}-devops-group
```

**Available Environments:**

- `dev` - Development environment
- `staging` - Staging environment
- `production` - Production environment

### Role Structure

Each environment has corresponding roles:

```
ttl-greenroom-{environment}-developer-role
ttl-greenroom-{environment}-devops-role
```

### User Assignment

Users are assigned to groups based on their `environment_permissions` configuration:

- **Developer Permission**: Basic development access
- **DevOps Permission**: Full Terraform and infrastructure management access

## Permission Levels

### Developer Group Permissions

Developer groups provide basic development access:

```yaml
Permissions:
  - Assume environment-specific developer role
  - Read access to most AWS services
  - Limited IAM permissions (read-only)
  - No Terraform state management
  - No infrastructure provisioning
```

**Key Actions Allowed:**

- `sts:AssumeRole` for environment developer role
- `iam:GetRole`, `iam:GetRolePolicy`, `iam:ListRolePolicies`
- `iam:GetUser`, `iam:ListUsers`, `iam:GetGroup`, `iam:ListGroups`

### DevOps Group Permissions

DevOps groups provide full infrastructure management access:

```yaml
Permissions:
  - Full Terraform state operations (S3, DynamoDB)
  - Assume environment developer role
  - Create/modify AWS resources within environment
  - Complete IAM management for environment resources
  - CloudWatch, logging, and monitoring access
```

**Key Actions Allowed:**

- All developer permissions PLUS:
- `s3:*` on Terraform state bucket
- `dynamodb:*` on Terraform lock table
- `ec2:*`, `rds:*`, `ecs:*`, `lambda:*` (with environment tags)
- `iam:CreateRole`, `iam:DeleteRole`, `iam:AttachRolePolicy`
- Complete infrastructure provisioning capabilities

### Environment Developer Role Permissions

Environment-specific roles provide resource access:

```yaml
Development Role:
  - Full access to dev environment resources
  - CloudWatch and logging access
  - Secrets Manager access
  - Deny access to production resources

Staging Role:
  - Full access to staging environment resources
  - Production-like permissions for testing
  - Limited cross-environment access

Production Role:
  - Full access to production environment resources
  - Enhanced monitoring and logging
  - Strict access controls and audit requirements
```

## Environment Access

### Access Patterns

1. **Dev-Only Access** (Most Common)

   ```hcl
   environments = ["dev"]
   environment_permissions = {
     dev = "developer"  # or "devops"
   }
   ```

2. **Multi-Environment Access**

   ```hcl
   environments = ["dev", "staging"]
   environment_permissions = {
     dev = "devops"      # Can manage dev infrastructure
     staging = "developer"  # Read-only staging access
   }
   ```

3. **Full Access** (Senior DevOps)

   ```hcl
   environments = ["dev", "staging", "production"]
   environment_permissions = {
     dev = "devops"
     staging = "devops"
     production = "developer"  # Read-only prod access
   }
   ```

## Setup Scripts

### 1. Add Single Developer

Use `scripts/add_developer.sh` to create a new developer:

```bash
./scripts/add_developer.sh <email> <username> <environments...>
```

**Example:**

```bash
# Add developer with dev access only
./scripts/add_developer.sh john.doe@company.com john.doe dev

# Add developer with multiple environments
./scripts/add_developer.sh jane.smith@company.com jane.smith dev staging
```

**What it creates:**

- `developers/{username}/` directory
- `main.tf` - Module configuration
- `variables.tf` - Variable definitions
- `terraform.tfvars` - Actual values
- `.gitignore` - Terraform ignore patterns

### 2. Add Multiple Developers

Use `scripts/add_developers_batch.sh` for bulk operations:

```bash
./scripts/add_developers_batch.sh
```

**Configuration:**
Edit the script to modify the developer list:

```bash
DEVELOPERS=(
    "michael@nicest.ai"
    "karthik@drylogics.com"
    "santhosh@drylogics.com"
    "sathya.arunachalam@drylogics.com"
)
```

### 3. Import Existing Developer

Use `scripts/import_developer.sh` to import existing IAM users:

```bash
./scripts/import_developer.sh <username>
```

**Example:**

```bash
./scripts/import_developer.sh john.doe
```

**What it imports:**

- IAM user
- Login profile (if exists)
- User policies
- Group memberships
- Group policy attachments

### 4. Remove Developer

Use `scripts/remove_developer.sh` to completely remove a developer:

```bash
./scripts/remove_developer.sh <username>
```

**Example:**

```bash
./scripts/remove_developer.sh john.doe
```

**What it removes:**

- All IAM resources
- Local Terraform state
- Developer directory

## Manual Configuration

### Step 1: Create Developer Directory

```bash
mkdir -p developers/{username}
cd developers/{username}
```

### Step 2: Create Configuration Files

**main.tf:**

```hcl
module "developer" {
  source = "../modules/iam-developers"

  email       = var.email
  username    = var.username
  environments = var.environments
  environment_permissions = var.environment_permissions
}
```

**variables.tf:**

```hcl
variable "email" {
  description = "Developer's email address"
  type        = string
  default     = "developer@company.com"
}

variable "username" {
  description = "Developer's username"
  type        = string
  default     = "username"
}

variable "environments" {
  description = "List of environments the developer should have access to"
  type        = list(string)
  default     = ["dev"]

  validation {
    condition     = alltrue([for env in var.environments : contains(["dev", "staging", "prod", "production"], env)])
    error_message = "Environments must be one of: dev, staging, prod, production"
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
```

**terraform.tfvars:**

```hcl
email       = "developer@company.com"
username    = "username"
environments = ["dev"]
environment_permissions = {
  dev = "developer"
}
```

### Step 3: Deploy Configuration

```bash
terraform init
terraform plan
terraform apply
```

## Management Operations

### View Developer Access

```bash
# List all groups for a user
aws iam get-groups-for-user --user-name john.doe

# Check group memberships
aws iam get-group --group-name ttl-greenroom-dev-developer-group
```

### Modify Developer Permissions

1. **Update terraform.tfvars:**

   ```hcl
   environments = ["dev", "staging"]
   environment_permissions = {
     dev = "devops"        # Upgrade to DevOps
     staging = "developer"  # Add staging access
   }
   ```

2. **Apply changes:**

   ```bash
   cd developers/{username}
   terraform plan
   terraform apply
   ```

### Rotate Developer Credentials

```bash
# Force password reset
aws iam update-login-profile --user-name john.doe --password-reset-required

# Generate new access keys (optional)
aws iam create-access-key --user-name john.doe
```

### Audit Developer Access

```bash
# Check user policies
aws iam list-attached-user-policies --user-name john.doe
aws iam list-user-policies --user-name john.doe

# Check group policies
aws iam list-attached-group-policies --group-name ttl-greenroom-dev-devops-group
```

## Configuration Examples

### Example 1: Basic Developer

```hcl
# developers/john.doe/terraform.tfvars
email       = "john.doe@company.com"
username    = "john.doe"
environments = ["dev"]
environment_permissions = {
  dev = "developer"
}
```

### Example 2: Senior Developer

```hcl
# developers/jane.smith/terraform.tfvars
email       = "jane.smith@company.com"
username    = "jane.smith"
environments = ["dev", "staging"]
environment_permissions = {
  dev = "devops"      # Can manage dev infrastructure
  staging = "developer"  # Read-only staging access
}
```

### Example 3: DevOps Engineer

```hcl
# developers/devops.lead/terraform.tfvars
email       = "devops.lead@company.com"
username    = "devops.lead"
environments = ["dev", "staging", "production"]
environment_permissions = {
  dev = "devops"
  staging = "devops"
  production = "devops"  # Full production access
}
```

### Example 4: Contractor (Limited Access)

```hcl
# developers/contractor/terraform.tfvars
email       = "contractor@external.com"
username    = "contractor"
environments = ["dev"]
environment_permissions = {
  dev = "developer"  # Dev-only, no infrastructure access
}
```

## Troubleshooting

### Common Issues

1. **"User already exists" Error**

   ```bash
   # Import existing user first
   ./scripts/import_developer.sh username
   ```

2. **"Group does not exist" Error**

   ```bash
   # Ensure global IAM resources are deployed
   cd global/
   terraform apply
   ```

3. **"Access Denied" Error**

   ```bash
   # Check your AWS credentials and permissions
   aws sts get-caller-identity
   ```

4. **Terraform State Conflicts**

   ```bash
   # Remove conflicting state
   terraform state rm module.developer.aws_iam_user.developer
   # Re-import
   terraform import module.developer.aws_iam_user.developer username
   ```

### Verification Commands

```bash
# Verify user creation
aws iam get-user --user-name username

# Verify group membership
aws iam get-groups-for-user --user-name username

# Test role assumption
aws sts assume-role --role-arn arn:aws:iam::ACCOUNT:role/ttl-greenroom-dev-developer-role --role-session-name test

# Check Terraform state
terraform state list
terraform state show module.developer.aws_iam_user.developer
```

### Cleanup Commands

```bash
# Remove user from all groups
aws iam remove-user-from-group --user-name username --group-name group-name

# Delete user policies
aws iam delete-user-policy --user-name username --policy-name policy-name

# Delete user
aws iam delete-user --user-name username
```

## Security Best Practices

1. **Least Privilege**: Start with developer permissions, upgrade to devops only when needed
2. **Environment Isolation**: Limit production access to essential personnel
3. **Regular Audits**: Review user access quarterly
4. **MFA Enforcement**: Require MFA for all users (configured separately)
5. **Access Keys**: Minimize use of programmatic access keys
6. **Monitoring**: Monitor IAM activities via CloudTrail

## Next Steps

After setting up developer access:

1. **Configure MFA**: Set up multi-factor authentication
2. **Distribute Credentials**: Securely share login credentials
3. **Documentation**: Share environment-specific access instructions
4. **Training**: Provide AWS and Terraform training
5. **Monitoring**: Set up access monitoring and alerting

For additional help, refer to the main infrastructure documentation or contact the DevOps team.
