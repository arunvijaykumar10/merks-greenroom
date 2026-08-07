# Lambda Functions Module
# This module creates Lambda functions with associated IAM roles and permissions

# IAM Role for Lambda execution
resource "aws_iam_role" "lambda_role" {
  for_each = var.functions

  name = "${var.project_name}-${each.key}-${var.environment}-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
      }
    ]
  })

  tags = merge(var.common_tags, {
    Name = "${var.project_name}-${each.key}-${var.environment}-role"
    Type = "iam-role"
  })
}

# Basic Lambda execution policy
resource "aws_iam_role_policy_attachment" "lambda_basic" {
  for_each = var.functions

  role       = aws_iam_role.lambda_role[each.key].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# Additional policy attachments if specified
resource "aws_iam_role_policy_attachment" "lambda_additional" {
  for_each = {
    for policy in local.policy_attachments : "${policy.function_key}.${policy.policy_arn}" => policy
  }

  role       = aws_iam_role.lambda_role[each.value.function_key].name
  policy_arn = each.value.policy_arn
}

# Custom IAM policies if specified
resource "aws_iam_policy" "lambda_custom" {
  for_each = {
    for policy in local.custom_policies : "${policy.function_key}.${policy.policy_name}" => policy
  }

  name        = "${var.project_name}-${each.value.function_key}-${var.environment}-${each.value.policy_name}"
  description = "Custom policy for ${each.value.function_key} Lambda function"
  policy      = each.value.policy_document

  tags = merge(var.common_tags, {
    Name = "${var.project_name}-${each.value.function_key}-${var.environment}-policy"
    Type = "iam-policy"
  })
}

# Attach custom policies to roles
resource "aws_iam_role_policy_attachment" "lambda_custom" {
  for_each = {
    for policy in local.custom_policies : "${policy.function_key}.${policy.policy_name}" => policy
  }

  role       = aws_iam_role.lambda_role[each.value.function_key].name
  policy_arn = aws_iam_policy.lambda_custom["${each.value.function_key}.${each.value.policy_name}"].arn
}

# Lambda functions
resource "aws_lambda_function" "function" {
  for_each = var.functions

  function_name = "${var.project_name}-${each.key}-${var.environment}"
  description   = lookup(each.value, "description", "Lambda function for ${each.key}")
  role          = aws_iam_role.lambda_role[each.key].arn
  handler       = each.value.handler
  runtime       = each.value.runtime
  timeout       = lookup(each.value, "timeout", 30)
  memory_size   = lookup(each.value, "memory_size", 128)

  # Source code
  filename         = lookup(each.value, "filename", null)
  source_code_hash = lookup(each.value, "filename", null) != null && fileexists(each.value.filename) ? filebase64sha256(each.value.filename) : null
  
  # For S3 source
  s3_bucket        = lookup(each.value, "s3_bucket", null)
  s3_key           = lookup(each.value, "s3_key", null)
  s3_object_version = lookup(each.value, "s3_object_version", null)

  # Environment variables
  dynamic "environment" {
    for_each = lookup(each.value, "environment_variables", null) != null ? [1] : []
    content {
      variables = each.value.environment_variables
    }
  }

  # VPC configuration
  dynamic "vpc_config" {
    for_each = lookup(each.value, "vpc_subnet_ids", null) != null ? [1] : []
    content {
      subnet_ids         = each.value.vpc_subnet_ids
      security_group_ids = lookup(each.value, "vpc_security_group_ids", [])
    }
  }

  # Dead letter config
  dynamic "dead_letter_config" {
    for_each = lookup(each.value, "dead_letter_target_arn", null) != null ? [1] : []
    content {
      target_arn = each.value.dead_letter_target_arn
    }
  }

  # Tracing config
  dynamic "tracing_config" {
    for_each = lookup(each.value, "tracing_mode", null) != null ? [1] : []
    content {
      mode = each.value.tracing_mode
    }
  }

  tags = merge(var.common_tags, {
    Name = "${var.project_name}-${each.key}-${var.environment}"
    Type = "lambda-function"
  })
}

# CloudWatch Log Group for each Lambda function
resource "aws_cloudwatch_log_group" "lambda_logs" {
  for_each = var.functions

  name              = "/aws/lambda/${aws_lambda_function.function[each.key].function_name}"
  retention_in_days = var.log_retention_days

  tags = merge(var.common_tags, {
    Name = "${var.project_name}-${each.key}-${var.environment}-logs"
    Type = "cloudwatch-log-group"
  })
}

# Lambda permissions for triggers
resource "aws_lambda_permission" "trigger" {
  for_each = {
    for permission in local.permissions : "${permission.function_key}.${permission.statement_id}" => permission
  }

  statement_id  = each.value.statement_id
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.function[each.value.function_key].function_name
  principal     = each.value.principal
  source_arn    = lookup(each.value, "source_arn", null)
}