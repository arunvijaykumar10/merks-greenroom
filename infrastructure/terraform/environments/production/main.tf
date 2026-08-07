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
    key            = "environments/production/terraform.tfstate"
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

  environment = "production"
  aws_region  = var.aws_region
}

# Local values for this environment
locals {
  environment = "production"
  env_tags = merge(module.shared.common_tags, {
    Environment = local.environment
    Region      = var.aws_region
  })
}

# Networking module
module "networking" {
  source = "../../modules/networking"

  environment     = local.environment
  aws_region      = var.aws_region
  project_name    = module.shared.project_name
  organization    = module.shared.organization
  common_tags     = local.env_tags

  vpc_cidr               = var.vpc_cidr
  enable_nat_gateway     = var.enable_nat_gateway
  single_nat_gateway     = var.single_nat_gateway
}

# Example: How to add SES to production environment
# Uncomment and configure these modules when ready to deploy full production infrastructure

/*
# Route 53 DNS module (required for SES)
module "route53" {
  source = "../../modules/route53"

  environment     = local.environment
  project_name    = module.shared.project_name
  organization    = module.shared.organization
  common_tags     = local.env_tags

  # VPC configuration
  vpc_id = module.networking.vpc_id

  # Domain configuration
  public_domain_name  = "greenroom.com"  # Replace with your production domain
  private_domain_name = "greenroom.internal"

  # Zone creation flags
  create_public_zone  = true
  create_private_zone = true
  force_destroy       = false  # Never destroy production DNS zones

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

  # TTL settings
  public_record_ttl  = 300
  private_record_ttl = 60

  # SSL certificate
  create_ssl_certificate = true

  depends_on = [module.networking, module.rds, module.elasticache, module.cognito]
}

# SES Email Configuration for Production
module "ses" {
  count = var.enable_ses ? 1 : 0

  source = "../../modules/ses"

  environment     = local.environment
  project_name    = module.shared.project_name
  organization    = module.shared.organization
  common_tags     = local.env_tags

  # Domain configuration
  domain_name = var.ses_domain_name
  route53_zone_id = module.route53.public_zone_id

  # DNS configuration
  dns_ttl = var.ses_dns_ttl

  # Email authentication records
  create_mx_record = var.ses_create_mx_record
  create_spf_record = var.ses_create_spf_record
  create_dmarc_record = var.ses_create_dmarc_record
  dmarc_policy = var.ses_dmarc_policy

  depends_on = [module.route53]
}
*/