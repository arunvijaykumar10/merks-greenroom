output "cluster_id" {
  description = "ID of the ECS cluster"
  value       = local.cluster_id
}

output "cluster_name" {
  description = "Name of the ECS cluster"
  value       = split("/", local.cluster_id)[1]
}

output "cluster_arn" {
  description = "ARN of the ECS cluster"
  value       = local.cluster_id
}

output "execution_role_arn" {
  description = "ARN of the ECS task execution role"
  value       = aws_iam_role.ecs_execution_role.arn
}

output "task_role_arn" {
  description = "ARN of the ECS task role"
  value       = aws_iam_role.ecs_task_role.arn
}

output "api_security_group_id" {
  description = "ID of the ECS API tasks security group"
  value       = local.api_security_group_id
}

output "app_security_group_id" {
  description = "ID of the ECS App tasks security group"
  value       = aws_security_group.ecs_app.id
}

# Backward compatibility
output "ecs_security_group_id" {
  description = "ID of the ECS API tasks security group (backward compatibility - use api_security_group_id instead)"
  value       = local.api_security_group_id
}

output "cloudwatch_log_group_names" {
  description = "Names of the CloudWatch log groups for applications"
  value       = { for k, v in aws_cloudwatch_log_group.app : k => v.name }
}

output "cloudwatch_log_group_arns" {
  description = "ARNs of the CloudWatch log groups for applications"
  value       = { for k, v in aws_cloudwatch_log_group.app : k => v.arn }
}

# Service and Task Definition Outputs
output "service_ids" {
  description = "IDs of the ECS services"
  value       = { for k, v in aws_ecs_service.app : k => v.id }
}

output "service_names" {
  description = "Names of the ECS services"
  value       = { for k, v in aws_ecs_service.app : k => v.name }
}

output "service_arns" {
  description = "ARNs of the ECS services"
  value       = { for k, v in aws_ecs_service.app : k => v.id }
}

output "task_definition_arns" {
  description = "ARNs of the task definitions"
  value       = { for k, v in aws_ecs_task_definition.app : k => v.arn }
}

output "task_definition_families" {
  description = "Families of the task definitions"
  value       = { for k, v in aws_ecs_task_definition.app : k => v.family }
}

output "task_definition_revisions" {
  description = "Revisions of the task definitions"
  value       = { for k, v in aws_ecs_task_definition.app : k => v.revision }
}

# Auto Scaling Outputs
output "autoscaling_target_resource_ids" {
  description = "Resource IDs of the autoscaling targets"
  value       = { for k, v in aws_appautoscaling_target.app : k => v.resource_id }
}

output "cpu_autoscaling_policy_arns" {
  description = "ARNs of the CPU autoscaling policies"
  value       = { for k, v in aws_appautoscaling_policy.cpu : k => v.arn }
}

output "memory_autoscaling_policy_arns" {
  description = "ARNs of the memory autoscaling policies"
  value       = { for k, v in aws_appautoscaling_policy.memory : k => v.arn }
}