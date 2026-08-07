# Lambda Functions
module "lambda" {
  source = "../../modules/lambda"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  aws_region   = var.aws_region
  common_tags  = local.env_tags

  functions = {
    # Cognito pre-signup Lambda
    pre-signup = {
      handler     = "index.handler"
      runtime     = "python3.9"
      filename    = "${local.project_root}/lambdas/build/fn-auth-pre-signup.zip"
      description = "Handles Cognito pre-signup events to check for existing users"
      timeout     = 10
      memory_size = 128

      # Environment variables
      environment_variables = {
        LOG_LEVEL = "INFO"
        # USER_POOL_ID not needed - Cognito provides it in event.userPoolId
      }

      # Policy attachments
      policy_attachments = [
        "arn:aws:iam::aws:policy/AmazonCognitoPowerUser"
      ]

      # Custom policies - using wildcard initially to avoid dependency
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
    }
  }

  log_retention_days = var.log_retention_days
}