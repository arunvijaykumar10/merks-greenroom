terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket         = "ttl-greenroom-terraform-state"
    key            = "environments/staging/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "ttl-greenroom-terraform-locks"
    encrypt        = true
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = local.env_tags
  }
}

# Data source to get global resources
data "terraform_remote_state" "global" {
  backend = "s3"

  config = {
    bucket = "ttl-greenroom-terraform-state"
    key    = "global/terraform.tfstate"
    region = "us-east-1"
  }
}

# Include shared configurations
module "shared" {
  source = "../../shared"

  environment = "dev"
  aws_region  = var.aws_region
}

# Local values for this environment
locals {
  environment = "dev"
  env_tags = merge(module.shared.common_tags, {
    Environment = local.environment
    Region      = var.aws_region
  })

  # Project root path (from environment directory to project root)
  project_root = "${path.module}/../../../.."
}

# Networking module
module "networking" {
  source = "../../modules/networking"

  environment  = local.environment
  aws_region   = var.aws_region
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  vpc_cidr           = var.vpc_cidr
  enable_nat_gateway = var.enable_nat_gateway
  single_nat_gateway = var.single_nat_gateway

  # Load balancer configuration
  enable_load_balancer       = var.enable_load_balancer
  enable_deletion_protection = false # Disabled for dev
  app_port                   = var.app_port
  api_port                   = var.api_port
  health_check_path          = var.health_check_path
  api_health_check_path      = var.api_health_check_path
  ssl_domain                 = var.public_domain_name


  # Subdomain configuration for host-based routing
  frontend_subdomain = "app.${var.public_domain_name}"
  api_subdomain      = "api.${var.public_domain_name}"

  # Use shorter target group name for staging (character limit)
  target_group_name_suffix = "web"
}



# ECR Repository
module "ecr" {
  source = "../../modules/ecr"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  # Application types to deploy
  apps = var.apps

  image_tag_mutability = var.ecr_image_tag_mutability
  scan_on_push         = var.ecr_scan_on_push
  max_image_count      = var.ecr_max_image_count
}

# RDS PostgreSQL module
module "rds" {
  source = "../../modules/rds"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  # Network configuration
  vpc_id               = module.networking.vpc_id
  db_subnet_group_name = module.networking.db_subnet_group_name

  # Allow connections from web security group
  allowed_security_groups = [
    module.networking.web_security_group_id
  ]

  # Allow connections from private subnets (where ECS tasks run)
  allowed_cidr_blocks = module.networking.private_subnet_cidrs

  # Allow VPN client access
  vpn_client_cidr = var.enable_vpn ? var.vpn_client_cidr : null

  # Allow VPN server access
  vpn_security_group_id = var.enable_vpn ? module.vpn[0].security_group_id : null

  # Database configuration
  database_name   = "greenroom"
  master_username = "postgres"

  # Use AWS Secrets Manager for password management
  manage_master_user_password = true

  # Instance configuration
  instance_class        = var.db_instance_class
  engine_version        = "17.4"
  allocated_storage     = var.db_allocated_storage
  max_allocated_storage = var.db_max_allocated_storage

  # GP3 storage with unlimited mode (autoscaling)
  storage_type = "gp3"
  storage_iops = 3000

  # Backup and maintenance (minimal for dev)
  backup_retention_period = var.db_backup_retention_period
  backup_window           = "03:00-04:00"
  maintenance_window      = "sun:04:00-sun:05:00"

  # Development-friendly settings
  deletion_protection = var.db_deletion_protection
  skip_final_snapshot = var.db_skip_final_snapshot

  # Monitoring and logging
  enabled_cloudwatch_logs_exports       = ["postgresql"]
  monitoring_interval                   = 60
  performance_insights_enabled          = true
  performance_insights_retention_period = 7

  depends_on = [module.networking]
}

# PostgreSQL Application Database for API Service
module "api_database" {
  source = "../../modules/postgresql-app-db"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  # Application configuration
  app_name          = "api"
  app_database_name = "greenroom_api_${local.environment}"
  app_user_name     = "greenroom_api_user"

  # RDS connection details
  db_host              = module.rds.db_instance_address
  db_port              = module.rds.db_instance_port
  master_database_name = module.rds.db_instance_name
  master_secret_arn    = module.rds.master_user_secret_arn

  # PostgreSQL extensions for Rails applications
  enable_extensions = ["uuid-ossp", "citext", "pgcrypto", "hstore"]
}

# ElastiCache Valkey module
module "elasticache" {
  source = "../../modules/elasticache"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  # Network configuration
  vpc_id             = module.networking.vpc_id
  private_subnet_ids = module.networking.private_subnet_ids

  # Allow connections from web security group
  allowed_security_groups = [
    module.networking.web_security_group_id
  ]

  # Allow connections from private subnets (where ECS tasks run)
  allowed_cidr_blocks = module.networking.private_subnet_cidrs

  # Allow VPN client access
  vpn_client_cidr = var.enable_vpn ? var.vpn_client_cidr : null

  # Allow VPN server access
  vpn_security_group_id = var.enable_vpn ? module.vpn[0].security_group_id : null

  # Engine configuration
  engine_version = var.cache_engine_version
  family         = var.cache_family
  node_type      = var.cache_node_type
  port           = var.cache_port

  # Cluster configuration (single node for dev)
  num_cache_nodes = var.cache_num_nodes

  # Security configuration (minimal for dev)
  at_rest_encryption_enabled = var.cache_at_rest_encryption_enabled
  transit_encryption_enabled = var.cache_transit_encryption_enabled

  # Backup configuration (minimal for dev)
  snapshot_retention_limit = var.cache_snapshot_retention_limit
  snapshot_window          = var.cache_snapshot_window

  # Maintenance configuration
  maintenance_window         = var.cache_maintenance_window
  auto_minor_version_upgrade = var.cache_auto_minor_version_upgrade

  # Monitoring
  log_retention_days = var.log_retention_days
}

# Route 53 DNS module
module "route53" {
  source = "../../modules/route53"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  # VPC configuration
  vpc_id = module.networking.vpc_id

  # Domain configuration
  public_domain_name  = var.public_domain_name
  private_domain_name = var.private_domain_name

  # Zone creation flags
  create_public_zone  = var.create_public_zone
  create_private_zone = var.create_private_zone
  force_destroy       = var.dns_force_destroy

  # DNS record creation flags
  create_alb_records   = true
  create_db_records    = true
  create_cache_records = true
  create_auth_record   = true

  # DNS record configuration
  alb_dns_name   = module.networking.load_balancer_dns_name
  cache_endpoint = module.elasticache.primary_endpoint_address
  db_endpoint    = module.rds.db_instance_endpoint
  cognito_domain = module.cognito.user_pool_domain
  # VPN DNS configuration (conditional)
  vpn_public_dns = var.enable_vpn ? module.vpn[0].instance_public_dns : null

  # VPN configuration
  enable_vpn = var.enable_vpn

  # TTL settings
  public_record_ttl  = var.public_record_ttl
  private_record_ttl = var.private_record_ttl

  # SSL certificate
  create_ssl_certificate = var.create_ssl_certificate

  depends_on = [module.networking, module.rds, module.elasticache, module.cognito, module.vpn]
}

# ==============================================================================
# Security Group Rules for ECS → RDS Communication
# ==============================================================================
# Note: ECS API security group access to RDS is now configured via
# the RDS module's allowed_security_groups variable (see RDS module configuration above)

# ==============================================================================
# Shared ECS Cluster for All Services
# ==============================================================================

# Shared ECS Fargate Cluster
resource "aws_ecs_cluster" "main" {
  name = "greenroom-${local.environment}-cluster"

  configuration {
    execute_command_configuration {
      logging = "OVERRIDE"
      log_configuration {
        cloud_watch_log_group_name = aws_cloudwatch_log_group.ecs_cluster.name
      }
    }
  }

  setting {
    name  = "containerInsights"
    value = "disabled" # Consistent with individual services
  }

  tags = merge(local.env_tags, {
    Name = "greenroom-${local.environment}-cluster"
    Type = "ecs-cluster"
  })
}

# CloudWatch Log Group for Shared ECS Cluster
resource "aws_cloudwatch_log_group" "ecs_cluster" {
  name              = "/ecs/cluster/greenroom-${local.environment}"
  retention_in_days = 7

  tags = merge(local.env_tags, {
    Name = "greenroom-${local.environment}-ecs-cluster-logs"
    Type = "cloudwatch-log-group"
  })
}

# ==============================================================================
# ECS Services (using shared cluster)
# ==============================================================================

# ECS Fargate Cluster and Service - Web App
module "ecs" {
  source = "../../modules/ecs"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  aws_region   = var.aws_region
  common_tags  = local.env_tags
  name_suffix  = "web"

  # Use shared cluster
  external_cluster_id = aws_ecs_cluster.main.id

  # Network configuration
  vpc_id             = module.networking.vpc_id
  private_subnet_ids = module.networking.private_subnet_ids

  # Target group configuration for load balancer
  target_group_arns = {
    web = module.networking.frontend_target_group_arn
  }

  # Security groups - VPC CIDR access is now handled within ECS module
  allowed_security_groups = []

  # Allow VPN client access
  vpn_client_cidr = var.enable_vpn ? var.vpn_client_cidr : null

  # Allow VPN server access
  vpn_security_group_id = var.enable_vpn ? module.vpn[0].security_group_id : null

  # Only deploy web app
  apps = ["web"]

  # Basic container configuration
  container_port  = 3000
  container_image = "${module.ecr.repository_urls["web"]}:latest"

  # Task configuration (minimal for dev)
  cpu           = 256
  memory        = 512
  desired_count = 1
  min_capacity  = 1
  max_capacity  = 3

  # Environment variables for web app
  environment_variables = {
    NODE_ENV                        = "production"
    VITE_PORT                       = "3000"
    AWS_REGION                      = var.aws_region
    COGNITO_USER_POOL_ID            = module.cognito.user_pool_id
    COGNITO_USER_POOL_WEB_CLIENT_ID = module.cognito.web_client_id
    VITE_API_HOST                   = "https://${module.networking.api_subdomain}"
  }

  # Monitoring
  enable_container_insights = false
  log_retention_days        = 7

  # ECS Exec for troubleshooting
  enable_execute_command = true

  depends_on = [module.networking]
}

# ECS Fargate Cluster and Service - API App
module "ecs_api" {
  source = "../../modules/ecs"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  aws_region   = var.aws_region
  common_tags  = local.env_tags
  name_suffix  = "api"

  # Use shared cluster
  external_cluster_id = aws_ecs_cluster.main.id

  # Network configuration
  vpc_id             = module.networking.vpc_id
  private_subnet_ids = module.networking.private_subnet_ids

  # Target group configuration for load balancer
  target_group_arns = {
    api = module.networking.api_target_group_arn
  }

  # Security groups - VPC CIDR access is now handled within ECS module
  allowed_security_groups = []

  # Allow VPN client access
  vpn_client_cidr = var.enable_vpn ? var.vpn_client_cidr : null

  # Allow VPN server access
  vpn_security_group_id = var.enable_vpn ? module.vpn[0].security_group_id : null

  # Only deploy API app
  apps = ["api"]

  # Container configuration for API
  container_port  = 3000
  container_image = "${module.ecr.repository_urls["api"]}:latest"

  # Task configuration (increased for API needs)
  cpu           = 1024
  memory        = 2048
  desired_count = 1
  min_capacity  = 1
  max_capacity  = 3

  # Environment variables for API
  environment_variables = {
    NODE_ENV  = "production"
    RAILS_ENV = "production"

    # Database configuration (non-secret values)
    GR_API_DATABASE_HOST = module.route53.connection_endpoints.db_host
    GR_API_DATABASE_PORT = "5432"
    GR_API_DATABASE_NAME = module.api_database.database_name

    # Redis/Valkey configuration - Cache
    GR_REDIS_CACHE_HOST = module.route53.connection_endpoints.cache_host
    GR_REDIS_CACHE_PORT = tostring(module.elasticache.port)

    # Redis/Valkey configuration - Sidekiq (same instance for now, separate for future flexibility)
    GR_REDIS_SIDEKIQ_HOST = module.route53.connection_endpoints.cache_host
    GR_REDIS_SIDEKIQ_PORT = tostring(module.elasticache.port)
    GR_REDIS_SIDEKIQ_DB   = "1"

    # API Configuration
    API_CORS_ORIGINS = jsonencode(["api.greenroom-dev.tabletoplabs.studio", "app.greenroom-dev.tabletoplabs.studio"])
    AWS_REGION       = var.aws_region
    AWS_BUCKET       = module.s3.bucket_name
  }

  # Secrets from AWS Secrets Manager
  secrets = {
    GR_API_DATABASE_USER      = "${module.api_database.secret_arn}:username::"
    GR_API_DATABASE_PASSWORD  = "${module.api_database.secret_arn}:password::"
    RAILS_SECRET_KEY_BASE     = aws_secretsmanager_secret.rails_secret_key_base.arn
    COGNITO_USER_POOL_ID      = "${aws_secretsmanager_secret.cognito_config.arn}:user_pool_id::"
    COGNITO_API_CLIENT_ID     = "${aws_secretsmanager_secret.cognito_config.arn}:api_client_id::"
    COGNITO_API_CLIENT_SECRET = "${aws_secretsmanager_secret.cognito_config.arn}:api_client_secret::"
  }

  # S3 Configuration
  s3_uploads_bucket_name = module.s3.bucket_name

  # Monitoring
  enable_container_insights = false
  log_retention_days        = 7

  # ECS Exec for troubleshooting
  enable_execute_command = true

  depends_on = [module.networking, module.api_database, module.s3]
}

# ECS Fargate Cluster and Service - Workers (Sidekiq)
module "ecs_workers" {
  source = "../../modules/ecs"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  aws_region   = var.aws_region
  common_tags  = local.env_tags
  name_suffix  = "workers"

  # Use shared cluster
  external_cluster_id = aws_ecs_cluster.main.id

  # Network configuration
  vpc_id             = module.networking.vpc_id
  private_subnet_ids = module.networking.private_subnet_ids

  # No target group configuration - workers don't need load balancer
  target_group_arns = {}

  # Security groups - VPC CIDR access is now handled within ECS module
  allowed_security_groups = []

  # Allow VPN client access
  vpn_client_cidr = var.enable_vpn ? var.vpn_client_cidr : null

  # Allow VPN server access
  vpn_security_group_id = var.enable_vpn ? module.vpn[0].security_group_id : null

  # Only deploy workers app
  apps = ["workers"]

  # Container configuration for Workers
  container_image = "${module.ecr.repository_urls["api"]}:latest"

  # App-specific configuration
  app_commands = {
    workers = ["bundle", "exec", "sidekiq"]
  }

  app_ports = {
    workers = null # Workers don't need ports exposed
  }

  # Task configuration
  cpu           = 512
  memory        = 1024
  desired_count = 1
  min_capacity  = 1
  max_capacity  = 5

  # Environment variables for Workers (same as API)
  environment_variables = {
    NODE_ENV  = "production"
    RAILS_ENV = "production"

    # Database configuration (non-secret values)
    GR_API_DATABASE_HOST = module.route53.connection_endpoints.db_host
    GR_API_DATABASE_PORT = "5432"
    GR_API_DATABASE_NAME = module.api_database.database_name

    # Redis/Valkey configuration - Cache
    GR_REDIS_CACHE_HOST = module.route53.connection_endpoints.cache_host
    GR_REDIS_CACHE_PORT = tostring(module.elasticache.port)

    # Redis/Valkey configuration - Sidekiq (same instance for now, separate for future flexibility)
    GR_REDIS_SIDEKIQ_HOST = module.route53.connection_endpoints.cache_host
    GR_REDIS_SIDEKIQ_PORT = tostring(module.elasticache.port)
    GR_REDIS_SIDEKIQ_DB   = "1"

    # API Configuration
    API_CORS_ORIGINS = jsonencode(["api.greenroom-dev.tabletoplabs.studio", "app.greenroom-dev.tabletoplabs.studio"])
    AWS_REGION       = var.aws_region
    AWS_BUCKET       = module.s3.bucket_name
  }

  # Secrets from AWS Secrets Manager (same as API)
  secrets = {
    GR_API_DATABASE_USER      = "${module.api_database.secret_arn}:username::"
    GR_API_DATABASE_PASSWORD  = "${module.api_database.secret_arn}:password::"
    RAILS_SECRET_KEY_BASE     = aws_secretsmanager_secret.rails_secret_key_base.arn
    COGNITO_USER_POOL_ID      = "${aws_secretsmanager_secret.cognito_config.arn}:user_pool_id::"
    COGNITO_API_CLIENT_ID     = "${aws_secretsmanager_secret.cognito_config.arn}:api_client_id::"
    COGNITO_API_CLIENT_SECRET = "${aws_secretsmanager_secret.cognito_config.arn}:api_client_secret::"
  }

  # S3 Configuration
  s3_uploads_bucket_name = module.s3.bucket_name

  # Monitoring
  enable_container_insights = false
  log_retention_days        = 7

  # ECS Exec for troubleshooting
  enable_execute_command = true

  depends_on = [module.networking, module.api_database, module.s3]
}

# ECS Task Definition for Rails Migrations (one-off execution)
resource "aws_ecs_task_definition" "api_rails_migrate" {
  family                   = "${module.shared.project_name}-api-rails-migrate-${local.environment}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = 256
  memory                   = 512
  execution_role_arn       = module.ecs_api.execution_role_arn
  task_role_arn            = module.ecs_api.task_role_arn

  container_definitions = jsonencode([
    {
      name  = "api-rails-migrate"
      image = "${module.ecr.repository_urls["api"]}:latest"

      essential = true

      # Override command to run migrations
      command = ["bundle", "exec", "rails", "db:migrate"]

      environment = [
        {
          name  = "NODE_ENV"
          value = "production"
        },
        {
          name  = "RAILS_ENV"
          value = "production"
        },
        {
          name  = "GR_API_DATABASE_HOST"
          value = module.route53.connection_endpoints.db_host
        },
        {
          name  = "GR_API_DATABASE_PORT"
          value = "5432"
        },
        {
          name  = "GR_API_DATABASE_NAME"
          value = module.api_database.database_name
        },
        {
          name  = "GR_REDIS_CACHE_HOST"
          value = module.route53.connection_endpoints.cache_host
        },
        {
          name  = "GR_REDIS_CACHE_PORT"
          value = tostring(module.elasticache.port)
        },
        {
          name  = "GR_REDIS_SIDEKIQ_HOST"
          value = module.route53.connection_endpoints.cache_host
        },
        {
          name  = "GR_REDIS_SIDEKIQ_PORT"
          value = tostring(module.elasticache.port)
        },
        {
          name  = "GR_REDIS_SIDEKIQ_DB"
          value = "1"
        }
      ]

      secrets = [
        {
          name      = "GR_API_DATABASE_USER"
          valueFrom = "${module.api_database.secret_arn}:username::"
        },
        {
          name      = "GR_API_DATABASE_PASSWORD"
          valueFrom = "${module.api_database.secret_arn}:password::"
        },
        {
          name      = "RAILS_SECRET_KEY_BASE"
          valueFrom = aws_secretsmanager_secret.rails_secret_key_base.arn
        }
      ]

      mountPoints = []
      volumesFrom = []

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = "/ecs/${module.shared.project_name}-api-rails-migrate-${local.environment}"
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }
    }
  ])

  tags = merge(local.env_tags, {
    Name = "${module.shared.project_name}-api-rails-migrate-${local.environment}"
    Type = "Migration"
  })
}

# CloudWatch Log Group for Rails Migrations
resource "aws_cloudwatch_log_group" "api_rails_migrate" {
  name              = "/ecs/${module.shared.project_name}-api-rails-migrate-${local.environment}"
  retention_in_days = 7

  tags = merge(local.env_tags, {
    Name = "${module.shared.project_name}-api-rails-migrate-${local.environment}"
    Type = "Migration"
  })
}

# S3 Uploads Bucket
module "s3" {
  source = "../../modules/s3"

  environment = local.environment
  common_tags = local.env_tags

  # CORS configuration for direct frontend uploads
  cors_allowed_origins = [
    "https://app.greenroom-dev.tabletoplabs.studio", # Update when staging domains are available
    "https://api.greenroom-dev.tabletoplabs.studio"  # Update when staging domains are available
  ]
}

# Cognito User Pool and Identity Pool
module "cognito" {
  source = "../../modules/cognito"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  # Password Policy
  password_minimum_length          = var.cognito_password_minimum_length
  password_require_lowercase       = var.cognito_password_require_lowercase
  password_require_numbers         = var.cognito_password_require_numbers
  password_require_symbols         = var.cognito_password_require_symbols
  password_require_uppercase       = var.cognito_password_require_uppercase
  temporary_password_validity_days = var.cognito_temporary_password_validity_days

  # Security Configuration
  mfa_configuration      = var.cognito_mfa_configuration
  advanced_security_mode = var.cognito_advanced_security_mode

  # Token Configuration
  refresh_token_validity_days = var.cognito_refresh_token_validity_days
  access_token_validity_hours = var.cognito_access_token_validity_hours
  id_token_validity_hours     = var.cognito_id_token_validity_hours

  # OAuth Configuration
  callback_urls = var.cognito_callback_urls
  logout_urls   = var.cognito_logout_urls

  # Domain Configuration
  create_domain = var.cognito_create_domain

  # Identity Pool Configuration
  create_identity_pool             = true
  allow_unauthenticated_identities = false

  # Custom Attributes - IMPORTANT: Cannot modify existing schema
  # Keep existing attributes and use them with new names in frontend
  custom_attributes = var.cognito_custom_attributes

  # Read and write attributes
  # Using original attribute names that exist in schema
  write_attributes = [
    "email",
    "phone_number",
    "given_name",
    "family_name",
    "custom:entity_name",
    "custom:entity_type",
    "custom:role_id"
  ]

  read_attributes = [
    "email",
    "email_verified",
    "phone_number",
    "phone_number_verified",
    "given_name",
    "family_name",
    "custom:entity_name",
    "custom:entity_type",
    "custom:role_id"
  ]

  # Lambda Triggers
  lambda_triggers = {
    pre_sign_up = module.lambda.function_arns["pre-signup"]
  }

  depends_on = [module.lambda]
}

# SES Email Configuration
module "ses" {
  count = var.enable_ses ? 1 : 0

  source = "../../modules/ses"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  # Domain configuration
  domain_name     = var.ses_domain_name
  route53_zone_id = module.route53.public_zone_id

  # DNS configuration
  dns_ttl = var.ses_dns_ttl

  # Email authentication records
  create_mx_record    = var.ses_create_mx_record
  create_spf_record   = var.ses_create_spf_record
  create_dmarc_record = var.ses_create_dmarc_record
  dmarc_policy        = var.ses_dmarc_policy

  # Monitoring configuration
  enable_event_publishing       = var.ses_enable_event_publishing
  enable_cloudwatch_events      = var.ses_enable_cloudwatch_events
  enable_sns_notifications      = var.ses_enable_sns_notifications
  notification_email            = var.ses_notification_email
  cloudwatch_log_retention_days = var.ses_cloudwatch_log_retention_days
  create_dashboard              = var.ses_create_dashboard
  event_types                   = var.ses_event_types

  depends_on = [module.route53]
}

# VPN Server Module (SSM Access Only)
module "vpn" {
  count = var.enable_vpn ? 1 : 0

  source = "../../modules/vpn"

  environment  = local.environment
  project_name = module.shared.project_name
  organization = module.shared.organization
  common_tags  = local.env_tags

  # Network configuration
  vpc_id           = module.networking.vpc_id
  vpc_cidr         = module.networking.vpc_cidr_block
  public_subnet_id = module.networking.public_subnet_ids[0]

  # VPN client network configuration
  vpn_client_cidr = var.vpn_client_cidr

  # Instance configuration
  instance_type    = var.vpn_instance_type
  root_volume_size = var.vpn_root_volume_size

  # OpenVPN configuration
  openvpn_port     = var.vpn_openvpn_port
  openvpn_protocol = var.vpn_openvpn_protocol

  # SSM Access configuration
  devops_group_name = var.vpn_devops_group_name
  ssm_bucket_name   = var.vpn_ssm_bucket_name

  # Note: DNS record creation is handled by Route53 module
  # Note: Server uses SSM Session Manager for secure access (no SSH)

  depends_on = [module.networking]
}

# ==============================================================================
# ECS API Security Group (created independently to avoid cycles)
# ==============================================================================





# ==============================================================================
# Rails Secret Key Base
# ==============================================================================

# Generate a secure random secret key for Rails
resource "random_password" "rails_secret_key_base" {
  length  = 128
  special = true
}

# Store Rails secret key in AWS Secrets Manager
resource "aws_secretsmanager_secret" "rails_secret_key_base" {
  name        = "${module.shared.organization}-${module.shared.project_name}-${local.environment}-rails-secret-key-base"
  description = "Rails secret key base for ${module.shared.project_name} in ${local.environment} environment"

  tags = merge(local.env_tags, {
    Name        = "${module.shared.organization}-${module.shared.project_name}-${local.environment}-rails-secret-key-base"
    Type        = "rails-secret"
    Application = "api"
    Environment = local.environment
  })
}

resource "aws_secretsmanager_secret_version" "rails_secret_key_base" {
  secret_id     = aws_secretsmanager_secret.rails_secret_key_base.id
  secret_string = random_password.rails_secret_key_base.result

  lifecycle {
    ignore_changes = [secret_string]
  }
}

# Store Cognito configuration in AWS Secrets Manager
resource "aws_secretsmanager_secret" "cognito_config" {
  name        = "${module.shared.organization}-${module.shared.project_name}-${local.environment}-cognito-config"
  description = "Cognito configuration (user pool ID, API client ID, and secret) for ${module.shared.project_name} in ${local.environment} environment"

  tags = merge(local.env_tags, {
    Name        = "${module.shared.organization}-${module.shared.project_name}-${local.environment}-cognito-config"
    Type        = "cognito-config"
    Application = "api"
    Environment = local.environment
  })
}

resource "aws_secretsmanager_secret_version" "cognito_config" {
  secret_id = aws_secretsmanager_secret.cognito_config.id
  secret_string = jsonencode({
    user_pool_id      = "us-east-2_6CjODKRfB"
    api_client_id     = "<REDACTED - rotate this Cognito app client, it was previously committed in plaintext>"
    api_client_secret = "<REDACTED - rotate this Cognito app client secret, it was previously committed in plaintext>"
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}