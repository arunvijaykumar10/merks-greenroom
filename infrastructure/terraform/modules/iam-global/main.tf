locals {
  name_prefix = "${var.organization}-${var.project_name}"
}

# Data source for current AWS account
data "aws_caller_identity" "current" {}

# Data source for current AWS partition
data "aws_partition" "current" {}

# ==============================================================================
# State Backend Resources (S3 and DynamoDB)
# ==============================================================================

resource "aws_s3_bucket" "terraform_state" {
  bucket = var.terraform_state_bucket

  tags = merge(var.common_tags, {
    Name        = var.terraform_state_bucket
    Description = "Terraform state storage"
    Purpose     = "terraform-backend"
  })
}

resource "aws_s3_bucket_versioning" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_dynamodb_table" "terraform_locks" {
  name           = var.terraform_state_lock_table
  billing_mode   = "PAY_PER_REQUEST"
  hash_key       = "LockID"

  attribute {
    name = "LockID"
    type = "S"
  }

  tags = merge(var.common_tags, {
    Name        = var.terraform_state_lock_table
    Description = "Terraform state locking"
    Purpose     = "terraform-backend"
  })
}

# ==============================================================================
# CI/CD IAM Role and Policies
# ==============================================================================

# Trust policy for CI/CD role
data "aws_iam_policy_document" "cicd_trust_policy" {
  statement {
    effect = "Allow"
    principals {
      type        = "AWS"
      identifiers = ["arn:${data.aws_partition.current.partition}:iam::${data.aws_caller_identity.current.account_id}:root"]
    }
    actions = ["sts:AssumeRole"]
    condition {
      test     = "Bool"
      variable = "aws:MultiFactorAuthPresent"
      values   = ["true"]
    }
  }

  # Allow trusted CI/CD principals (like GitHub Actions) if provided
  dynamic "statement" {
    for_each = length(var.trusted_cicd_principals) > 0 ? [1] : []
    content {
      effect = "Allow"
      principals {
        type        = "Federated"
        identifiers = var.trusted_cicd_principals
      }
      actions = ["sts:AssumeRoleWithWebIdentity"]
    }
  }
}

resource "aws_iam_role" "cicd_role" {
  name               = var.cicd_role_name
  assume_role_policy = data.aws_iam_policy_document.cicd_trust_policy.json

  tags = merge(var.common_tags, {
    Name        = var.cicd_role_name
    Description = "Role for CI/CD Terraform operations"
    Purpose     = "cicd"
  })
}

# CI/CD policy for Terraform operations
data "aws_iam_policy_document" "cicd_policy" {
  # Full access to manage infrastructure
  statement {
    sid = "TerraformOperations"
    effect = "Allow"
    actions = [
      "*"
    ]
    resources = ["*"]
  }
}

resource "aws_iam_policy" "cicd_policy" {
  name        = "${local.name_prefix}-cicd-policy"
  description = "Policy for CI/CD Terraform operations"
  policy      = data.aws_iam_policy_document.cicd_policy.json

  tags = var.common_tags
}

resource "aws_iam_role_policy_attachment" "cicd_role" {
  role       = aws_iam_role.cicd_role.name
  policy_arn = aws_iam_policy.cicd_policy.arn
}

# ==============================================================================
# Environment-specific Developer Roles
# ==============================================================================

# Create developer roles for each environment
resource "aws_iam_role" "environment_developer_roles" {
  for_each = toset(var.environments)

  name = "${local.name_prefix}-${each.key}-developer-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          AWS = "arn:${data.aws_partition.current.partition}:iam::${data.aws_caller_identity.current.account_id}:root"
        }
        Condition = {
          StringEquals = {
            "aws:PrincipalType" = "User"
          }
          Bool = {
            "aws:MultiFactorAuthPresent" = "true"
          }
        }
      }
    ]
  })

  tags = merge(var.common_tags, {
    Name        = "${local.name_prefix}-${each.key}-developer-role"
    Environment = each.key
    Description = "Developer role for ${each.key} environment"
    Purpose     = "development"
  })
}

# Environment-specific developer policies
data "aws_iam_policy_document" "environment_developer_policy" {
  for_each = toset(var.environments)

  # Full access to environment-specific resources
  statement {
    sid = "EnvironmentResourceAccess"
    effect = "Allow"
    actions = [
      "ec2:*",
      "s3:*",
      "rds:*",
      "cloudwatch:*",
      "logs:*",
      "lambda:*",
      "ecs:*",
      "ecr:*",
      "secretsmanager:*",
      "ssm:*",
      "ses:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestedRegion"
      values   = ["*"]
    }
  }

  # Limited IAM access for environment-specific roles
  statement {
    sid = "LimitedIAMAccess"
    effect = "Allow"
    actions = [
      "iam:GetRole",
      "iam:GetRolePolicy",
      "iam:ListRolePolicies",
      "iam:ListAttachedRolePolicies",
      "iam:PassRole"
    ]
    resources = [
      "arn:${data.aws_partition.current.partition}:iam::${data.aws_caller_identity.current.account_id}:role/${local.name_prefix}-${each.key}-*"
    ]
  }

  # ECR permissions for Docker image operations
  statement {
    sid = "ECRImageOperations"
    effect = "Allow"
    actions = [
      "ecr:GetAuthorizationToken",
      "ecr:BatchCheckLayerAvailability",
      "ecr:GetDownloadUrlForLayer",
      "ecr:BatchGetImage",
      "ecr:InitiateLayerUpload",
      "ecr:UploadLayerPart",
      "ecr:CompleteLayerUpload",
      "ecr:PutImage",
      "ecr:GetRepositoryPolicy",
      "ecr:DescribeRepositories",
      "ecr:ListImages",
      "ecr:DescribeImages",
      "ecr:BatchDeleteImage"
    ]
    resources = ["*"]
  }

  # Deny access to production resources for non-production environments
  dynamic "statement" {
    for_each = each.key != "production" ? [1] : []
    content {
      sid = "DenyProductionAccess"
      effect = "Deny"
      actions = ["*"]
      resources = ["*"]
      condition {
        test     = "StringLike"
        variable = "aws:RequestTag/Environment"
        values   = ["production"]
      }
    }
  }
}

resource "aws_iam_policy" "environment_developer_policies" {
  for_each = toset(var.environments)

  name        = "${local.name_prefix}-${each.key}-developer-policy"
  description = "Policy for developers in ${each.key} environment"
  policy      = data.aws_iam_policy_document.environment_developer_policy[each.key].json

  tags = merge(var.common_tags, {
    Environment = each.key
  })
}

resource "aws_iam_role_policy_attachment" "environment_developer_roles" {
  for_each = toset(var.environments)

  role       = aws_iam_role.environment_developer_roles[each.key].name
  policy_arn = aws_iam_policy.environment_developer_policies[each.key].arn
}

# ==============================================================================
# Environment-specific DevOps Groups (for Terraform operations)
# ==============================================================================

# Create DevOps groups for each environment
resource "aws_iam_group" "environment_devops_groups" {
  for_each = toset(var.environments)

  name = "${local.name_prefix}-${each.key}-devops-group"
}

# DevOps group policies with Terraform permissions
data "aws_iam_policy_document" "environment_devops_group_policy" {
  for_each = toset(var.environments)

  # Terraform state operations
  statement {
    sid = "TerraformStateOperations"
    effect = "Allow"
    actions = [
      "s3:GetObject",
      "s3:PutObject",
      "s3:DeleteObject",
      "s3:ListBucket",
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:DeleteItem",
      "dynamodb:UpdateItem",
      "dynamodb:Query",
      "dynamodb:Scan"
    ]
    resources = [
      "arn:${data.aws_partition.current.partition}:s3:::${var.terraform_state_bucket}",
      "arn:${data.aws_partition.current.partition}:s3:::${var.terraform_state_bucket}/*",
      "arn:${data.aws_partition.current.partition}:dynamodb:*:*:table/${var.terraform_state_lock_table}"
    ]
  }

  # Assume the environment developer role for resource management
  statement {
    sid = "AssumeDeveloperRole"
    effect = "Allow"
    actions = ["sts:AssumeRole"]
    resources = [aws_iam_role.environment_developer_roles[each.key].arn]
  }

  # IAM permissions for Terraform operations (limited to project resources)
  statement {
    sid = "IAMAccess"
    effect = "Allow"
    actions = [
      "iam:GetRole",
      "iam:GetRolePolicy",
      "iam:ListRolePolicies",
      "iam:ListAttachedRolePolicies",
      "iam:PassRole",
      "iam:GetUser",
      "iam:ListUsers",
      "iam:GetGroup",
      "iam:ListGroups",
      "iam:GetPolicy",
      "iam:ListPolicies",
      "iam:CreateRole",
      "iam:DeleteRole",
      "iam:AttachRolePolicy",
      "iam:DetachRolePolicy",
      "iam:PutRolePolicy",
      "iam:DeleteRolePolicy",
      "iam:UpdateAssumeRolePolicy",
      "iam:TagRole",
      "iam:UntagRole"
    ]
    resources = [
      "arn:${data.aws_partition.current.partition}:iam::${data.aws_caller_identity.current.account_id}:role/${local.name_prefix}-${each.key}-*",
      "arn:${data.aws_partition.current.partition}:iam::${data.aws_caller_identity.current.account_id}:policy/${local.name_prefix}-${each.key}-*"
    ]
  }

  # EC2/VPC permissions for Terraform operations
  statement {
    sid = "EC2VPCAccess"
    effect = "Allow"
    actions = [
      "ec2:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # S3 permissions for Terraform operations
  statement {
    sid = "S3Access"
    effect = "Allow"
    actions = [
      "s3:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # RDS permissions for Terraform operations
  statement {
    sid = "RDSAccess"
    effect = "Allow"
    actions = [
      "rds:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # ElastiCache permissions for Terraform operations
  statement {
    sid = "ElastiCacheAccess"
    effect = "Allow"
    actions = [
      "elasticache:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # ECR permissions for Terraform operations
  statement {
    sid = "ECRAccess"
    effect = "Allow"
    actions = [
      "ecr:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # ECS permissions for Terraform operations
  statement {
    sid = "ECSAccess"
    effect = "Allow"
    actions = [
      "ecs:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # Cognito permissions for Terraform operations
  statement {
    sid = "CognitoAccess"
    effect = "Allow"
    actions = [
      "cognito-idp:*",
      "cognito-identity:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # CloudWatch and Logs permissions for Terraform operations
  statement {
    sid = "CloudWatchAccess"
    effect = "Allow"
    actions = [
      "cloudwatch:*",
      "logs:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # Route53 permissions for Terraform operations
  statement {
    sid = "Route53Access"
    effect = "Allow"
    actions = [
      "route53:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # ACM permissions for Terraform operations
  statement {
    sid = "ACMAccess"
    effect = "Allow"
    actions = [
      "acm:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # Secrets Manager permissions for Terraform operations
  statement {
    sid = "SecretsManagerAccess"
    effect = "Allow"
    actions = [
      "secretsmanager:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # Lambda permissions for Terraform operations
  statement {
    sid = "LambdaAccess"
    effect = "Allow"
    actions = [
      "lambda:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # SSM permissions for Terraform operations
  statement {
    sid = "SSMAccess"
    effect = "Allow"
    actions = [
      "ssm:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # SES permissions for Terraform operations
  statement {
    sid = "SESAccess"
    effect = "Allow"
    actions = [
      "ses:*"
    ]
    resources = ["*"]
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Project"
      values   = [local.name_prefix]
    }
    condition {
      test     = "StringLike"
      variable = "aws:RequestTag/Environment"
      values   = [each.key]
    }
  }

  # Project-specific secrets access for DevOps operations
  statement {
    sid = "ProjectSecretsAccess"
    effect = "Allow"
    actions = [
      "secretsmanager:GetSecretValue",
      "secretsmanager:DescribeSecret"
    ]
    resources = [
      "arn:aws:secretsmanager:*:${data.aws_caller_identity.current.account_id}:secret:${local.name_prefix}-${each.key}-*",
      "arn:aws:secretsmanager:*:${data.aws_caller_identity.current.account_id}:secret:rds-db-credentials/*"
    ]
  }

  # Read access for all resources (needed for Terraform plan/refresh)
  statement {
    sid = "ReadAccess"
    effect = "Allow"
    actions = [
      "ec2:Describe*",
      "s3:Get*",
      "s3:List*",
      "rds:Describe*",
      "elasticache:Describe*",
      "ecr:Describe*",
      "ecr:List*",
      "ecs:Describe*",
      "cognito-idp:Describe*",
      "cognito-idp:List*",
      "cognito-identity:Describe*",
      "cognito-identity:List*",
      "cloudwatch:Describe*",
      "cloudwatch:List*",
      "logs:Describe*",
      "logs:List*",
      "route53:Get*",
      "route53:List*",
      "acm:Describe*",
      "acm:List*",
      "secretsmanager:Describe*",
      "secretsmanager:List*",
      "lambda:Get*",
      "lambda:List*",
      "ssm:Describe*",
      "ssm:List*",
      "ses:Describe*",
      "ses:Get*",
      "ses:List*",
      "iam:Get*",
      "iam:List*"
    ]
    resources = ["*"]
  }

  # ECS Exec permissions for dev environment only (for troubleshooting)
  dynamic "statement" {
    for_each = each.key == "dev" ? [1] : []
    content {
      sid = "ECSExecAccess"
      effect = "Allow"
      actions = [
        "ecs:ExecuteCommand",
        "ssmmessages:CreateControlChannel",
        "ssmmessages:CreateDataChannel",
        "ssmmessages:OpenControlChannel",
        "ssmmessages:OpenDataChannel"
      ]
      resources = [
        "arn:${data.aws_partition.current.partition}:ecs:*:${data.aws_caller_identity.current.account_id}:cluster/${local.name_prefix}-dev",
        "arn:${data.aws_partition.current.partition}:ecs:*:${data.aws_caller_identity.current.account_id}:task/${local.name_prefix}-dev/*",
        "arn:${data.aws_partition.current.partition}:ecs:*:${data.aws_caller_identity.current.account_id}:service/${local.name_prefix}-dev/*"
      ]
    }
  }
}

resource "aws_iam_policy" "environment_devops_group_policies" {
  for_each = toset(var.environments)

  name        = "${local.name_prefix}-${each.key}-devops-group-policy"
  description = "Policy for DevOps group in ${each.key} environment with Terraform permissions"
  policy      = data.aws_iam_policy_document.environment_devops_group_policy[each.key].json

  tags = merge(var.common_tags, {
    Environment = each.key
  })
}

resource "aws_iam_group_policy_attachment" "environment_devops_groups" {
  for_each = toset(var.environments)

  group      = aws_iam_group.environment_devops_groups[each.key].name
  policy_arn = aws_iam_policy.environment_devops_group_policies[each.key].arn
}

# ==============================================================================
# Environment-specific Developer Groups (for regular development work)
# ==============================================================================

# Create developer groups for each environment
resource "aws_iam_group" "environment_developer_groups" {
  for_each = toset(var.environments)

  name = "${local.name_prefix}-${each.key}-developer-group"
}

# Developer group policies (basic access without Terraform permissions)
data "aws_iam_policy_document" "environment_developer_group_policy" {
  for_each = toset(var.environments)

  # Assume the environment developer role for resource access
  statement {
    sid = "AssumeDeveloperRole"
    effect = "Allow"
    actions = ["sts:AssumeRole"]
    resources = [aws_iam_role.environment_developer_roles[each.key].arn]
  }

  # Basic IAM read permissions
  statement {
    sid = "BasicIAMAccess"
    effect = "Allow"
    actions = [
      "iam:GetRole",
      "iam:GetRolePolicy",
      "iam:ListRolePolicies",
      "iam:ListAttachedRolePolicies",
      "iam:GetUser",
      "iam:ListUsers",
      "iam:GetGroup",
      "iam:ListGroups"
    ]
    resources = ["*"]
  }

  # ECR authentication for Docker login
  statement {
    sid = "ECRAuthentication"
    effect = "Allow"
    actions = [
      "ecr:GetAuthorizationToken"
    ]
    resources = ["*"]
  }
}

resource "aws_iam_policy" "environment_developer_group_policies" {
  for_each = toset(var.environments)

  name        = "${local.name_prefix}-${each.key}-developer-group-policy"
  description = "Policy for developer group in ${each.key} environment (basic access)"
  policy      = data.aws_iam_policy_document.environment_developer_group_policy[each.key].json

  tags = merge(var.common_tags, {
    Environment = each.key
  })
}

resource "aws_iam_group_policy_attachment" "environment_developer_groups" {
  for_each = toset(var.environments)

  group      = aws_iam_group.environment_developer_groups[each.key].name
  policy_arn = aws_iam_policy.environment_developer_group_policies[each.key].arn
}