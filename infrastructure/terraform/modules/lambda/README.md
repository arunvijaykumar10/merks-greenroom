# Lambda Module

This module creates AWS Lambda functions with associated IAM roles, policies, and CloudWatch log groups.

## Features

- Creates multiple Lambda functions using a map-based configuration
- Configures IAM roles and policies for each function
- Sets up CloudWatch log groups with configurable retention
- Supports Lambda layers
- Configures function triggers and permissions
- Supports VPC integration
- Handles environment variables

## Usage

```hcl
module "lambda" {
  source = "../../modules/lambda"

  environment  = "dev"
  project_name = "greenroom"
  organization = "tabletoplabs"
  aws_region   = "us-east-1"
  common_tags  = local.env_tags

  functions = {
    # Cognito pre-signup Lambda
    pre-signup = {
      handler       = "index.handler"
      runtime       = "nodejs18.x"
      filename      = "${local.project_root}/lambdas/build/fn-auth-pre-signup.zip"
      description   = "Cognito pre-signup handler"
      timeout       = 10
      memory_size   = 128

      # Optional environment variables
      environment_variables = {
        LOG_LEVEL = "INFO"
      }

      # Optional policy attachments
      policy_attachments = [
        "arn:aws:iam::aws:policy/AmazonCognitoPowerUser"
      ]

      # Optional custom policies
      custom_policies = {
        cognito_access = jsonencode({
          Version = "2012-10-17"
          Statement = [
            {
              Effect = "Allow"
              Action = [
                "cognito-idp:AdminGetUser",
                "cognito-idp:AdminDeleteUser"
              ]
              Resource = "*"
            }
          ]
        })
      }

      # Optional permissions for triggers
      permissions = [
        {
          statement_id = "AllowCognitoInvoke"
          principal    = "cognito-idp.amazonaws.com"
          source_arn   = "arn:aws:cognito-idp:${var.aws_region}:${data.aws_caller_identity.current.account_id}:userpool/*"
        }
      ]
    }
  }

  log_retention_days = 7
}
```

## Inputs

| Name | Description | Type | Default | Required |
|------|-------------|------|---------|----------|
| environment | Environment name (dev, staging, production) | `string` | n/a | yes |
| project_name | Name of the project | `string` | n/a | yes |
| organization | Organization name | `string` | n/a | yes |
| aws_region | AWS region | `string` | n/a | yes |
| common_tags | Common tags to be applied to all resources | `map(string)` | `{}` | no |
| functions | Map of Lambda functions to create | `map(object)` | n/a | yes |
| log_retention_days | CloudWatch log retention period in days | `number` | `7` | no |
| layer_arns | Map of Lambda layer ARNs to attach to functions | `map(list(string))` | `{}` | no |

## Outputs

| Name | Description |
|------|-------------|
| function_arns | ARNs of the Lambda functions |
| function_names | Names of the Lambda functions |
| function_invoke_arns | Invoke ARNs of the Lambda functions |
| role_arns | ARNs of the IAM roles |
| role_names | Names of the IAM roles |
| log_group_names | Names of the CloudWatch log groups |
| log_group_arns | ARNs of the CloudWatch log groups |

## Lambda File Naming Convention

Lambda functions should be built using the project's build system and follow this naming convention:

- **Build Directory**: `lambdas/build/` (from project root)
- **Naming Pattern**: `fn-{category}-{function-name}.zip`
- **Path from Environment**: `${local.project_root}/lambdas/build/fn-{category}-{function-name}.zip`

### Project Root Local Variable

Define a local variable in your environment's `main.tf`:

```hcl
locals {
  # Project root path (from environment directory to project root)
  project_root = "${path.module}/../../../.."
}
```

### Examples

- `lambdas/auth/pre-signup/` → `fn-auth-pre-signup.zip`
- `lambdas/notifications/payroll-complete/` → `fn-notifications-payroll-complete.zip`
- `lambdas/webhooks/stripe-events/` → `fn-webhooks-stripe-events.zip`

### Building Lambda Functions

Use the project's build scripts to create deployment packages:

```bash
# Build all lambda functions
./scripts/lambda/build-all.sh

# Build specific function
cd lambdas/auth/pre-signup && npm run build && npm run package
```
