# ==============================================================================
# ECS Cluster Configuration
# ==============================================================================

# Local values for naming
locals {
  name_suffix = var.name_suffix != "" ? "-${var.name_suffix}" : ""
}

# Local value to determine which cluster to use
locals {
  cluster_id = var.external_cluster_id
}

# CloudWatch Log Group for Applications
resource "aws_cloudwatch_log_group" "app" {
  for_each = toset(var.apps)

  name              = "/ecs/${var.project_name}-${each.value}-${var.environment}"
  retention_in_days = var.log_retention_days

  tags = merge(var.common_tags, {
    Name    = "${var.project_name}-${each.value}-${var.environment}-logs"
    Type    = "cloudwatch-log-group"
    AppType = each.value
  })
}

# ECS Task Execution Role
resource "aws_iam_role" "ecs_execution_role" {
  name = "${var.project_name}${local.name_suffix}-${var.environment}-ecs-execution-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
      }
    ]
  })

  tags = merge(var.common_tags, {
    Name = "${var.project_name}-${var.environment}-ecs-execution-role"
    Type = "iam-role"
  })
}

# Attach the ECS task execution role policy
resource "aws_iam_role_policy_attachment" "ecs_execution_role_policy" {
  role       = aws_iam_role.ecs_execution_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# Additional policy for ECR access
resource "aws_iam_role_policy" "ecs_execution_ecr_policy" {
  name = "${var.project_name}-${var.environment}-ecs-execution-ecr-policy"
  role = aws_iam_role.ecs_execution_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "ecr:GetAuthorizationToken",
          "ecr:BatchCheckLayerAvailability",
          "ecr:GetDownloadUrlForLayer",
          "ecr:BatchGetImage"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Resource = flatten([
          for log_group in aws_cloudwatch_log_group.app : [
            log_group.arn,
            "${log_group.arn}:*"
          ]
        ])
      },
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue",
          "secretsmanager:DescribeSecret"
        ]
        Resource = [
          # RDS master credentials
          "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:rds-db-credentials/*",
          # Application-specific database credentials
          "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:${var.organization}-${var.project_name}-${var.environment}-*-db-credentials*",
          # Rails secret key base
          "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:${var.organization}-${var.project_name}-${var.environment}-rails-secret-key-base*",
          # Cognito configuration
          "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:${var.organization}-${var.project_name}-${var.environment}-cognito-config*"
        ]
      },
      {
        Effect = "Allow"
        Action = [
          # User Pool Admin Operations (CRUD)
          "cognito-idp:AdminCreateUser",
          "cognito-idp:AdminDeleteUser",
          "cognito-idp:AdminUpdateUserAttributes",
          "cognito-idp:AdminGetUser",
          "cognito-idp:AdminSetUserPassword",
          "cognito-idp:AdminSetUserMFAPreference",
          "cognito-idp:AdminDisableUser",
          "cognito-idp:AdminEnableUser",
          "cognito-idp:AdminResetUserPassword",
          "cognito-idp:AdminConfirmSignUp",
          "cognito-idp:AdminAddUserToGroup",
          "cognito-idp:AdminRemoveUserFromGroup",
          "cognito-idp:AdminListGroupsForUser",
          "cognito-idp:ListUsers",
          "cognito-idp:ListUsersInGroup",

          # Authentication Operations
          "cognito-idp:InitiateAuth",
          "cognito-idp:RespondToAuthChallenge",
          "cognito-idp:ConfirmSignUp",
          "cognito-idp:ResendConfirmationCode",
          "cognito-idp:ForgotPassword",
          "cognito-idp:ConfirmForgotPassword",
          "cognito-idp:ChangePassword",
          "cognito-idp:SetUserMFAPreference",
          "cognito-idp:AssociateSoftwareToken",
          "cognito-idp:VerifySoftwareToken",
          "cognito-idp:AdminInitiateAuth",
          "cognito-idp:AdminRespondToAuthChallenge",
          "cognito-idp:GlobalSignOut",
          "cognito-idp:GetUser",
          "cognito-idp:UpdateUserAttributes",
          "cognito-idp:VerifyUserAttribute",
          "cognito-idp:GetUserAttributeVerificationCode",

          # User Pool Management
          "cognito-idp:DescribeUserPool",
          "cognito-idp:DescribeUserPoolClient",
          "cognito-idp:ListUserPools",
          "cognito-idp:ListUserPoolClients",
          "cognito-idp:ListGroups",
          "cognito-idp:GetGroup",
          "cognito-idp:CreateGroup",
          "cognito-idp:UpdateGroup",
          "cognito-idp:DeleteGroup"
        ]
        Resource = "*"
      }
    ]
  })
}

# ECS Task Role (for application permissions)
resource "aws_iam_role" "ecs_task_role" {
  name = "${var.project_name}${local.name_suffix}-${var.environment}-ecs-task-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
      }
    ]
  })

  tags = merge(var.common_tags, {
    Name = "${var.project_name}-${var.environment}-ecs-task-role"
    Type = "iam-role"
  })
}

# Task role policy for application-specific permissions
resource "aws_iam_role_policy" "ecs_task_policy" {
  name = "${var.project_name}-${var.environment}-ecs-task-policy"
  role = aws_iam_role.ecs_task_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = concat([
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue",
          "secretsmanager:DescribeSecret"
        ]
        Resource = [
          # RDS master credentials
          "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:rds-db-credentials/*",
          # Application-specific database credentials
          "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:${var.organization}-${var.project_name}-${var.environment}-*-db-credentials*",
          # Rails secret key base
          "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:${var.organization}-${var.project_name}-${var.environment}-rails-secret-key-base*",
          # Cognito configuration
          "arn:aws:secretsmanager:${var.aws_region}:${data.aws_caller_identity.current.account_id}:secret:${var.organization}-${var.project_name}-${var.environment}-cognito-config*"
        ]
      },
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Resource = flatten([
          for log_group in aws_cloudwatch_log_group.app : [
            log_group.arn,
            "${log_group.arn}:*"
          ]
        ])
      },
      {
        Effect = "Allow"
        Action = [
          "ses:SendEmail",
          "ses:SendRawEmail",
          "ses:GetSendQuota",
          "ses:GetSendStatistics"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          # User Pool Admin Operations (CRUD)
          "cognito-idp:AdminCreateUser",
          "cognito-idp:AdminDeleteUser",
          "cognito-idp:AdminUpdateUserAttributes",
          "cognito-idp:AdminGetUser",
          "cognito-idp:AdminSetUserPassword",
          "cognito-idp:AdminSetUserMFAPreference",
          "cognito-idp:AdminDisableUser",
          "cognito-idp:AdminEnableUser",
          "cognito-idp:AdminResetUserPassword",
          "cognito-idp:AdminConfirmSignUp",
          "cognito-idp:AdminAddUserToGroup",
          "cognito-idp:AdminRemoveUserFromGroup",
          "cognito-idp:AdminListGroupsForUser",
          "cognito-idp:ListUsers",
          "cognito-idp:ListUsersInGroup",

          # Authentication Operations
          "cognito-idp:InitiateAuth",
          "cognito-idp:RespondToAuthChallenge",
          "cognito-idp:ConfirmSignUp",
          "cognito-idp:ResendConfirmationCode",
          "cognito-idp:ForgotPassword",
          "cognito-idp:ConfirmForgotPassword",
          "cognito-idp:ChangePassword",
          "cognito-idp:SetUserMFAPreference",
          "cognito-idp:AssociateSoftwareToken",
          "cognito-idp:VerifySoftwareToken",
          "cognito-idp:AdminInitiateAuth",
          "cognito-idp:AdminRespondToAuthChallenge",
          "cognito-idp:GlobalSignOut",
          "cognito-idp:GetUser",
          "cognito-idp:UpdateUserAttributes",
          "cognito-idp:VerifyUserAttribute",
          "cognito-idp:GetUserAttributeVerificationCode",

          # User Pool Management
          "cognito-idp:DescribeUserPool",
          "cognito-idp:DescribeUserPoolClient",
          "cognito-idp:ListUserPools",
          "cognito-idp:ListUserPoolClients",
          "cognito-idp:ListGroups",
          "cognito-idp:GetGroup",
          "cognito-idp:CreateGroup",
          "cognito-idp:UpdateGroup",
          "cognito-idp:DeleteGroup"
        ]
        Resource = "*"
      }],
      var.s3_uploads_bucket_name != null ? [{
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject",
          "s3:ListBucket",
          "s3:GetObjectVersion",
          "s3:DeleteObjectVersion"
        ]
        Resource = [
          "arn:aws:s3:::${var.s3_uploads_bucket_name}",
          "arn:aws:s3:::${var.s3_uploads_bucket_name}/*"
        ]
      }] : []
    )
  })
}

# Additional policy for ECS Exec (conditional)
resource "aws_iam_role_policy" "ecs_exec_policy" {
  count = var.enable_execute_command ? 1 : 0
  name  = "${var.project_name}-${var.environment}-ecs-exec-policy"
  role  = aws_iam_role.ecs_task_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "ssmmessages:CreateControlChannel",
          "ssmmessages:CreateDataChannel",
          "ssmmessages:OpenControlChannel",
          "ssmmessages:OpenDataChannel"
        ]
        Resource = "*"
      }
    ]
  })
}

# ECR Repository policy to allow pull access from ECS tasks
# This is created here to ensure proper dependency on the IAM roles
resource "aws_ecr_repository_policy" "app_policy" {
  count = var.ecr_repository_name != null ? 1 : 0

  repository = var.ecr_repository_name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "AllowPull"
        Effect = "Allow"
        Principal = {
          AWS = [
            aws_iam_role.ecs_task_role.arn,
            aws_iam_role.ecs_execution_role.arn
          ]
        }
        Action = [
          "ecr:GetDownloadUrlForLayer",
          "ecr:BatchGetImage",
          "ecr:BatchCheckLayerAvailability"
        ]
      }
    ]
  })

  depends_on = [
    aws_iam_role.ecs_execution_role,
    aws_iam_role.ecs_task_role
  ]
}

# ECS API Security Group (only create if external one not provided)
resource "aws_security_group" "ecs_api" {
  count = var.external_api_security_group_id == null ? 1 : 0

  name_prefix = "${var.project_name}-api-${var.environment}-"
  description = "Security group for ECS API tasks in ${var.environment}"
  vpc_id      = var.vpc_id

  # Allow inbound traffic on container port from anywhere within VPC
  ingress {
    from_port   = var.container_port
    to_port     = var.container_port
    protocol    = "tcp"
    cidr_blocks = [data.aws_vpc.main.cidr_block]
    description = "Allow HTTP traffic from anywhere within VPC"
  }

  # Allow inbound traffic on container port from allowed security groups
  dynamic "ingress" {
    for_each = var.allowed_security_groups
    content {
      from_port       = var.container_port
      to_port         = var.container_port
      protocol        = "tcp"
      security_groups = [ingress.value]
      description     = "Allow HTTP traffic from security group ${ingress.value}"
    }
  }

  # Allow VPN client access if enabled
  dynamic "ingress" {
    for_each = var.vpn_client_cidr != null ? [1] : []
    content {
      from_port   = var.container_port
      to_port     = var.container_port
      protocol    = "tcp"
      cidr_blocks = [var.vpn_client_cidr]
      description = "Allow HTTP traffic from VPN clients"
    }
  }

  # Allow VPN server access if enabled
  dynamic "ingress" {
    for_each = var.vpn_security_group_id != null ? [1] : []
    content {
      from_port       = var.container_port
      to_port         = var.container_port
      protocol        = "tcp"
      security_groups = [var.vpn_security_group_id]
      description     = "Allow HTTP traffic from VPN server"
    }
  }

  # Allow all outbound traffic
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
    description = "Allow all outbound traffic"
  }

  tags = merge(var.common_tags, {
    Name = "${var.project_name}-api-${var.environment}"
    Type = "ECS-API"
  })

  lifecycle {
    create_before_destroy = true
    # Ignore changes to ingress rules to prevent drift from dynamic data sources
    ignore_changes = [ingress]
  }
}

# Local value to get the correct security group ID
locals {
  api_security_group_id = var.external_api_security_group_id != null ? var.external_api_security_group_id : aws_security_group.ecs_api[0].id
}

# Security Group for App ECS tasks
resource "aws_security_group" "ecs_app" {
  name        = "${var.project_name}${local.name_suffix}-${var.environment}-ecs-app"
  description = "Security group for ECS App tasks"
  vpc_id      = var.vpc_id

  # Allow inbound traffic on container port from anywhere within VPC
  ingress {
    from_port   = var.container_port
    to_port     = var.container_port
    protocol    = "tcp"
    cidr_blocks = [data.aws_vpc.main.cidr_block]
    description = "Allow HTTP traffic from anywhere within VPC"
  }

  # Allow inbound traffic from ALB
  dynamic "ingress" {
    for_each = var.allowed_security_groups
    content {
      from_port       = var.container_port
      to_port         = var.container_port
      protocol        = "tcp"
      security_groups = [ingress.value]
    }
  }

  # Allow traffic from VPN clients
  dynamic "ingress" {
    for_each = var.vpn_client_cidr != null ? [1] : []
    content {
      from_port   = var.container_port
      to_port     = var.container_port
      protocol    = "tcp"
      cidr_blocks = [var.vpn_client_cidr]
      description = "Container access from VPN clients"
    }
  }

  # Allow traffic from VPN server security group
  dynamic "ingress" {
    for_each = var.vpn_security_group_id != null ? [1] : []
    content {
      from_port       = var.container_port
      to_port         = var.container_port
      protocol        = "tcp"
      security_groups = [var.vpn_security_group_id]
      description     = "Container access from VPN server"
    }
  }

  # Allow SSH access from VPN clients (for debugging)
  dynamic "ingress" {
    for_each = var.vpn_client_cidr != null ? [1] : []
    content {
      from_port   = 22
      to_port     = 22
      protocol    = "tcp"
      cidr_blocks = [var.vpn_client_cidr]
      description = "SSH access from VPN clients"
    }
  }

  # Allow SSH access from VPN server security group (for debugging)
  dynamic "ingress" {
    for_each = var.vpn_security_group_id != null ? [1] : []
    content {
      from_port       = 22
      to_port         = 22
      protocol        = "tcp"
      security_groups = [var.vpn_security_group_id]
      description     = "SSH access from VPN server"
    }
  }

  # Allow all outbound traffic
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.common_tags, {
    Name    = "${var.project_name}-${var.environment}-ecs-app-sg"
    Type    = "security-group"
    Service = "app"
  })

  # Ignore changes to ingress rules to prevent drift from dynamic data sources
  lifecycle {
    ignore_changes = [ingress]
  }
}

# Data source for current AWS account ID
data "aws_caller_identity" "current" {}

# Data source to get VPC information including CIDR block
data "aws_vpc" "main" {
  id = var.vpc_id
}