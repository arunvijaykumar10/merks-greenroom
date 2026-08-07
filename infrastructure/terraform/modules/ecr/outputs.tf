output "repository_urls" {
  description = "URLs of the ECR repositories"
  value       = { for k, v in aws_ecr_repository.app : k => v.repository_url }
}

output "repository_names" {
  description = "Names of the ECR repositories"
  value       = { for k, v in aws_ecr_repository.app : k => v.name }
}

output "repository_arns" {
  description = "ARNs of the ECR repositories"
  value       = { for k, v in aws_ecr_repository.app : k => v.arn }
}

output "registry_id" {
  description = "Registry ID of the ECR repositories"
  value       = data.aws_caller_identity.current.account_id
}
