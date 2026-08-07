# Greenroom Infrastructure

This directory contains the Terraform configuration for the Greenroom infrastructure across multiple environments.

## Architecture Overview

The infrastructure is organized into the following environments:

- **Development** (`environments/dev/`) - Lightweight configuration for development
- **Staging** (`environments/staging/`) - Production-like configuration for testing
- **Production** (`environments/production/`) - Full production configuration

## Modules

### Core Infrastructure Modules

- **networking** - VPC, subnets, security groups, and load balancers
- **rds** - PostgreSQL database with automated backups and monitoring
- **elasticache** - Valkey (Redis-compatible) cache cluster
- **ecs** - ECS Fargate cluster and services
- **ecr** - Container registry for application images
- **route53** - DNS management with public and private hosted zones
- **cognito** - User authentication and identity management
- **s3** - Object storage for uploads and static assets
- **ses** - Email service with domain verification and authentication

### SES Email Configuration

The SES module provides comprehensive email infrastructure with the following features:

#### Domain Verification

- Automatic domain identity verification
- DKIM (DomainKeys Identified Mail) configuration
- Mail from domain setup

#### DNS Records Created

- **MX Record** (optional) - For receiving emails via SES
- **TXT Records** - Domain verification and mail from verification
- **DKIM CNAME Records** - Three DKIM tokens for email authentication
- **SPF Records** - Sender Policy Framework records for both domain and mail from domain
- **DMARC Record** - Domain-based Message Authentication, Reporting & Conformance

#### Email Authentication Features

**SPF (Sender Policy Framework)**

```
v=spf1 include:amazonses.com ~all
```

**DMARC Policy**

```
v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; ruf=mailto:dmarc@yourdomain.com; sp=quarantine; adkim=r; aspf=r;
```

**DKIM Configuration**

- Three DKIM tokens automatically generated
- CNAME records created for each token
- Automatic verification status monitoring

#### Environment-Specific Configuration

**Development Environment**

```hcl
variable "enable_ses" {
  default = true
}

variable "ses_domain_name" {
  default = "greenroom-dev.tabletoplabs.studio"
}

variable "ses_create_mx_record" {
  default = false  # Disabled for dev
}

variable "ses_create_spf_record" {
  default = true
}

variable "ses_create_dmarc_record" {
  default = true
}
```

**Staging Environment**

```hcl
variable "ses_domain_name" {
  default = "greenroom.tabletoplabs.studio"
}

variable "ses_dmarc_policy" {
  default = "v=DMARC1; p=quarantine; rua=mailto:dmarc@greenroom.tabletoplabs.studio; ruf=mailto:dmarc@greenroom.tabletoplabs.studio; sp=quarantine; adkim=r; aspf=r;"
}
```

**Production Environment**

```hcl
variable "ses_domain_name" {
  default = "greenroom.com"  # Your production domain
}

variable "ses_create_mx_record" {
  default = true  # Enable for production if receiving emails
}

variable "ses_dmarc_policy" {
  default = "v=DMARC1; p=reject; rua=mailto:dmarc@greenroom.com; ruf=mailto:dmarc@greenroom.com; sp=reject; adkim=r; aspf=r;"
}
```

## Deployment

### Prerequisites

1. AWS CLI configured with appropriate credentials
2. Terraform >= 1.0 installed
3. S3 bucket for Terraform state (configured in each environment)
4. DynamoDB table for state locking

### Deploying an Environment

```bash
# Navigate to the environment directory
cd infrastructure/terraform/environments/dev

# Initialize Terraform
terraform init

# Plan the deployment
terraform plan

# Apply the configuration
terraform apply
```

### SES Verification Process

After deploying the SES module:

1. **Domain Verification**: The domain will be automatically verified once DNS records propagate
2. **DKIM Verification**: Three DKIM tokens will be created and verified automatically
3. **Mail From Verification**: The mail from domain will be verified automatically

#### Monitoring Verification Status

```bash
# Check SES verification status
terraform output ses_domain_identity_verification_status
terraform output ses_dkim_verification_status
terraform output ses_mail_from_verification_status
```

#### DNS Records to Verify

After deployment, verify these DNS records exist in your Route53 hosted zone:

1. **Domain Verification**: `_amazonses.yourdomain.com` (TXT)
2. **DKIM Records**: `[token1]._domainkey.yourdomain.com` (CNAME) × 3
3. **Mail From Verification**: `_amazonses.mail.yourdomain.com` (TXT)
4. **SPF Records**: `yourdomain.com` and `mail.yourdomain.com` (TXT)
5. **DMARC Record**: `_dmarc.yourdomain.com` (TXT)
6. **MX Record** (if enabled): `yourdomain.com` (MX)

## Security Considerations

### Email Authentication Best Practices

1. **SPF**: Always include Amazon SES in your SPF record
2. **DKIM**: Use all three DKIM tokens for maximum deliverability
3. **DMARC**: Start with `p=quarantine` and gradually move to `p=reject`
4. **Monitoring**: Set up DMARC reporting to monitor email authentication

### Production Recommendations

1. **DMARC Policy**: Use `p=reject` in production for maximum security
2. **MX Records**: Enable MX records if you need to receive emails
3. **Monitoring**: Set up CloudWatch alarms for SES metrics
4. **Backup**: Consider using multiple domains for redundancy

## Troubleshooting

### Common Issues

1. **DNS Propagation**: Allow 24-48 hours for DNS changes to propagate globally
2. **Verification Delays**: SES verification can take up to 72 hours
3. **SPF Conflicts**: Ensure no conflicting SPF records exist
4. **DMARC Policy**: Start with monitoring mode before enforcing

### Verification Commands

```bash
# Check DNS records
dig TXT _amazonses.yourdomain.com
dig CNAME [dkim-token]._domainkey.yourdomain.com
dig TXT yourdomain.com
dig TXT _dmarc.yourdomain.com

# Check SES status via AWS CLI
aws ses get-identity-verification-attributes --identities yourdomain.com
aws ses get-identity-dkim-attributes --identities yourdomain.com
```

## Cost Optimization

### Development Environment

- Minimal SES configuration
- No MX records (sending only)
- Basic DMARC policy

### Staging Environment

- Full email authentication setup
- Monitoring-focused DMARC policy
- SPF and DKIM enabled

### Production Environment

- Complete email infrastructure
- Strict DMARC policy
- MX records for receiving emails
- Comprehensive monitoring

## Support

For issues with the infrastructure:

1. Check the Terraform state and logs
2. Verify DNS records are properly configured
3. Monitor SES verification status
4. Review CloudWatch metrics for SES performance
