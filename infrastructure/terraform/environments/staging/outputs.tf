output "vpc_id" {
  description = "ID of the VPC"
  value       = module.networking.vpc_id
}

output "public_subnet_ids" {
  description = "IDs of the public subnets"
  value       = module.networking.public_subnet_ids
}

output "private_subnet_ids" {
  description = "IDs of the private subnets"
  value       = module.networking.private_subnet_ids
}

output "database_subnet_ids" {
  description = "IDs of the database subnets"
  value       = module.networking.database_subnet_ids
}

output "web_security_group_id" {
  description = "ID of the web security group"
  value       = module.networking.web_security_group_id
}

output "database_security_group_id" {
  description = "ID of the database security group"
  value       = module.networking.database_security_group_id
}

output "environment" {
  description = "Environment name"
  value       = local.environment
}

output "region" {
  description = "AWS region"
  value       = var.aws_region
}

# RDS Outputs
output "db_instance_endpoint" {
  description = "RDS instance connection endpoint"
  value       = module.rds.db_instance_endpoint
}

output "db_instance_identifier" {
  description = "RDS instance identifier"
  value       = module.rds.db_instance_identifier
}

output "db_instance_name" {
  description = "Database name"
  value       = module.rds.db_instance_name
}

output "db_instance_username" {
  description = "Master username"
  value       = module.rds.db_instance_username
  sensitive   = true
}

output "db_instance_port" {
  description = "Database port"
  value       = module.rds.db_instance_port
}

output "db_instance_address" {
  description = "Database address (hostname)"
  value       = module.rds.db_instance_address
}

output "db_security_group_id" {
  description = "Security group ID for the RDS instance"
  value       = module.rds.db_security_group_id
}

output "master_user_secret_arn" {
  description = "ARN of the master user secret (AWS Secrets Manager)"
  value       = module.rds.master_user_secret_arn
  sensitive   = true
}

# API Database outputs
output "api_database_name" {
  description = "Name of the API application database"
  value       = module.api_database.database_name
}

output "api_database_secret_arn" {
  description = "ARN of the API database credentials secret (AWS Secrets Manager)"
  value       = module.api_database.secret_arn
  sensitive   = true
}

output "api_database_secret_name" {
  description = "Name of the API database credentials secret (AWS Secrets Manager)"
  value       = module.api_database.secret_name
}

# Networking outputs
output "load_balancer_dns_name" {
  description = "DNS name of the load balancer"
  value       = module.networking.load_balancer_dns_name
}

output "load_balancer_url" {
  description = "URL of the load balancer"
  value       = module.networking.load_balancer_dns_name != null ? "http://${module.networking.load_balancer_dns_name}" : null
}

output "load_balancer_arn" {
  description = "ARN of the load balancer"
  value       = module.networking.load_balancer_arn
}

output "load_balancer_zone_id" {
  description = "Zone ID of the load balancer"
  value       = module.networking.load_balancer_zone_id
}

output "frontend_target_group_arn" {
  description = "ARN of the frontend target group"
  value       = module.networking.frontend_target_group_arn
}

output "api_target_group_arn" {
  description = "ARN of the API target group"
  value       = module.networking.api_target_group_arn
}

output "http_listener_arn" {
  description = "ARN of the HTTP listener"
  value       = module.networking.http_listener_arn
}

output "ssl_domain" {
  description = "Domain for SSL certificate"
  value       = module.networking.ssl_domain
}

output "frontend_subdomain" {
  description = "Frontend subdomain"
  value       = module.networking.frontend_subdomain
}

output "api_subdomain" {
  description = "API subdomain"
  value       = module.networking.api_subdomain
}

# ECR outputs
output "ecr_repository_urls" {
  description = "URLs of the ECR repositories"
  value       = module.ecr.repository_urls
}

output "ecr_repository_names" {
  description = "Names of the ECR repositories"
  value       = module.ecr.repository_names
}

# ECS outputs
output "ecs_cluster_name" {
  description = "Name of the ECS cluster (web and api share the same cluster)"
  value       = module.ecs.cluster_name
}

output "ecs_service_names" {
  description = "Names of the ECS services"
  value       = merge(module.ecs.service_names, module.ecs_api.service_names)
}

output "ecs_task_definition_arns" {
  description = "ARNs of the ECS task definitions"
  value       = merge(module.ecs.task_definition_arns, module.ecs_api.task_definition_arns)
}

output "api_rails_migrate_task_definition_arn" {
  description = "ARN of the Rails migration task definition (for CI/CD one-off execution)"
  value       = aws_ecs_task_definition.api_rails_migrate.arn
}

# ElastiCache outputs
output "cache_replication_group_id" {
  description = "ID of the ElastiCache replication group"
  value       = module.elasticache.replication_group_id
}

output "cache_primary_endpoint_address" {
  description = "Address of the primary cache endpoint"
  value       = module.elasticache.primary_endpoint_address
}

output "cache_port" {
  description = "Port of the ElastiCache cluster"
  value       = module.elasticache.port
}

output "cache_security_group_id" {
  description = "ID of the ElastiCache security group"
  value       = module.elasticache.security_group_id
}

# Route 53 DNS outputs
output "public_zone_id" {
  description = "ID of the public hosted zone"
  value       = module.route53.public_zone_id
}

output "public_zone_name_servers" {
  description = "Name servers for the public hosted zone"
  value       = module.route53.public_zone_name_servers
}

output "private_zone_id" {
  description = "ID of the private hosted zone"
  value       = module.route53.private_zone_id
}

output "ssl_certificate_arn" {
  description = "ARN of the SSL certificate"
  value       = module.route53.ssl_certificate_arn
}

# Public URLs
output "app_url" {
  description = "App URL"
  value       = module.route53.connection_endpoints.app_url
}

output "api_url" {
  description = "API URL"
  value       = module.route53.connection_endpoints.api_url
}

output "admin_url" {
  description = "Admin URL"
  value       = module.route53.connection_endpoints.admin_url
}

output "employee_url" {
  description = "Employee URL"
  value       = module.route53.connection_endpoints.employee_url
}

# Private endpoints
output "cache_internal_host" {
  description = "Internal cache hostname"
  value       = module.route53.connection_endpoints.cache_host
}

output "db_internal_host" {
  description = "Internal database hostname"
  value       = module.route53.connection_endpoints.db_host
}

# RDS outputs
output "rds_endpoint" {
  description = "RDS instance endpoint"
  value       = module.rds.db_instance_endpoint
  sensitive   = true
}

output "rds_database_name" {
  description = "Name of the database"
  value       = module.rds.db_instance_name
}

# Useful deployment information
output "deployment_info" {
  description = "Deployment information for the development environment"
  value = {
    environment = "dev"
    region      = var.aws_region

    # Public URLs
    app_url      = module.route53.connection_endpoints.app_url
    api_url      = module.route53.connection_endpoints.api_url
    admin_url    = module.route53.connection_endpoints.admin_url
    employee_url = module.route53.connection_endpoints.employee_url
    auth_url     = module.route53.connection_endpoints.auth_url

    # Load balancer direct access
    load_balancer_url = module.networking.load_balancer_dns_name != null ? "http://${module.networking.load_balancer_dns_name}" : null

    # Container deployment
    ecr_repositories = module.ecr.repository_urls
    ecs_cluster      = module.ecs.cluster_name
    ecs_services     = merge(module.ecs.service_names, module.ecs_api.service_names)
    api_migrate_task = aws_ecs_task_definition.api_rails_migrate.arn

    # Database connection (internal DNS)
    database_host = module.route53.connection_endpoints.db_host
    database_name = module.rds.db_instance_name

    # Cache connection (internal DNS)
    cache_host = module.route53.connection_endpoints.cache_host
    cache_port = module.elasticache.port

    # DNS zones
    public_domain  = var.public_domain_name
    private_domain = var.private_domain_name

    # SSL certificate
    ssl_certificate_arn = module.route53.ssl_certificate_arn

    # Infrastructure IDs
    vpc_id             = module.networking.vpc_id
    private_subnet_ids = module.networking.private_subnet_ids
    public_subnet_ids  = module.networking.public_subnet_ids
  }
}

# Cognito Outputs
output "cognito_user_pool_id" {
  description = "ID of the Cognito User Pool"
  value       = module.cognito.user_pool_id
}

output "cognito_user_pool_arn" {
  description = "ARN of the Cognito User Pool"
  value       = module.cognito.user_pool_arn
}

output "cognito_user_pool_endpoint" {
  description = "Endpoint of the Cognito User Pool"
  value       = module.cognito.user_pool_endpoint
}

output "cognito_user_pool_domain" {
  description = "Domain of the Cognito User Pool"
  value       = module.cognito.user_pool_domain
}

output "cognito_web_client_id" {
  description = "ID of the Cognito User Pool Web Client"
  value       = module.cognito.web_client_id
}

output "cognito_api_client_id" {
  description = "ID of the Cognito User Pool API Client"
  value       = module.cognito.api_client_id
}

output "cognito_auth_config" {
  description = "Complete authentication configuration for applications"
  value       = module.cognito.auth_config
  sensitive   = false
}

# SES Outputs
output "ses_domain_identity_arn" {
  description = "ARN of the SES domain identity"
  value       = var.enable_ses ? module.ses[0].domain_identity_arn : null
}

output "ses_domain_identity_verification_status" {
  description = "Verification status of the SES domain identity"
  value       = var.enable_ses ? module.ses[0].domain_identity_verification_status : null
}

output "ses_dkim_verification_status" {
  description = "DKIM verification status"
  value       = var.enable_ses ? module.ses[0].dkim_verification_status : null
}

output "ses_mail_from_domain" {
  description = "Mail from domain"
  value       = var.enable_ses ? module.ses[0].mail_from_domain : null
}

output "ses_mail_from_verification_status" {
  description = "Verification status of mail from domain"
  value       = var.enable_ses ? module.ses[0].mail_from_verification_status : null
}

output "ses_domain_name" {
  description = "SES domain name"
  value       = var.enable_ses ? module.ses[0].domain_name : null
}

output "ses_configuration_set_name" {
  description = "SES configuration set name"
  value       = var.enable_ses ? module.ses[0].configuration_set_name : null
}

output "ses_sns_topic_arn" {
  description = "SES SNS topic ARN for notifications"
  value       = var.enable_ses ? module.ses[0].sns_topic_arn : null
}

output "ses_dashboard_url" {
  description = "URL to SES monitoring dashboard"
  value       = var.enable_ses ? module.ses[0].dashboard_url : null
}

output "ses_monitoring_config" {
  description = "SES monitoring configuration"
  value       = var.enable_ses ? module.ses[0].monitoring_config : null
}
# Lambda outputs
output "lambda_function_arns" {
  description = "ARNs of the Lambda functions"
  value       = module.lambda.function_arns
}

output "lambda_function_names" {
  description = "Names of the Lambda functions"
  value       = module.lambda.function_names
}

# ==============================================================================
# VPN Information (if enabled)
# ==============================================================================

output "vpn_instance_id" {
  description = "🖥️ EC2 instance ID for the VPN server (for SSM access)"
  value       = var.enable_vpn ? module.vpn[0].instance_id : null
}

output "vpn_public_ip" {
  description = "📡 Public IP address of the VPN server (for OpenVPN clients)"
  value       = var.enable_vpn ? module.vpn[0].instance_public_ip : null
}

output "vpn_public_dns" {
  description = "🌍 Public DNS name of the VPN server (for OpenVPN clients)"
  value       = var.enable_vpn ? module.vpn[0].instance_public_dns : null
}

output "vpn_server_endpoint" {
  description = "🔗 VPN server endpoint for client configurations (IP:port)"
  value       = var.enable_vpn ? module.vpn[0].vpn_server_endpoint : null
}

output "vpn_client_cidr" {
  description = "🌐 CIDR block for VPN clients"
  value       = var.enable_vpn ? module.vpn[0].vpn_client_cidr : null
}

output "vpn_security_group_id" {
  description = "🔐 ID of the VPN server security group"
  value       = var.enable_vpn ? module.vpn[0].security_group_id : null
}

output "vpn_access_notes" {
  description = "📋 Information about VPN server access and client connectivity"
  value       = var.enable_vpn ? "VPN server provides access to all VPC resources (10.0.0.0/16) for clients in ${var.vpn_client_cidr}. Connect via OpenVPN client using the provided .ovpn files." : null
}

output "ansible_ssm_bucket_name" {
  description = "🪣 S3 bucket name used by Ansible SSM connection plugin"
  value       = var.enable_vpn ? module.vpn[0].ansible_ssm_bucket_name : null
}

output "vpn_dns_name" {
  description = "🌐 DNS name for the VPN server"
  value       = var.enable_vpn ? "vpn.greenroom-dev.tabletoplabs.studio" : null
}

output "aws_region" {
  description = "🌍 AWS region"
  value       = var.aws_region
}