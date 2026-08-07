output "function_arns" {
  description = "ARNs of the Lambda functions"
  value       = { for k, v in aws_lambda_function.function : k => v.arn }
}

output "function_names" {
  description = "Names of the Lambda functions"
  value       = { for k, v in aws_lambda_function.function : k => v.function_name }
}

output "function_invoke_arns" {
  description = "Invoke ARNs of the Lambda functions"
  value       = { for k, v in aws_lambda_function.function : k => v.invoke_arn }
}

output "role_arns" {
  description = "ARNs of the IAM roles"
  value       = { for k, v in aws_iam_role.lambda_role : k => v.arn }
}

output "role_names" {
  description = "Names of the IAM roles"
  value       = { for k, v in aws_iam_role.lambda_role : k => v.name }
}

output "log_group_names" {
  description = "Names of the CloudWatch log groups"
  value       = { for k, v in aws_cloudwatch_log_group.lambda_logs : k => v.name }
}

output "log_group_arns" {
  description = "ARNs of the CloudWatch log groups"
  value       = { for k, v in aws_cloudwatch_log_group.lambda_logs : k => v.arn }
}