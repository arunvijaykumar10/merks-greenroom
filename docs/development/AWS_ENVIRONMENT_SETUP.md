# New Environment Infrastructure Setup Guide

This guide walks you through setting up a complete new environment (dev, staging, or production) for the Greenroom project. Due to several interdependencies, the setup must be done in a specific order.

## Overview

Setting up a new environment involves several components that depend on each other:

1. **Global Infrastructure** (shared resources)
2. **Environment-Specific Infrastructure** (VPC, networking, databases)
3. **VPN Infrastructure** (for secure database access)
4. **Database Initialization** (requires VPN connection)
5. **Application Services** (ECS, load balancers)
6. **HTTPS & Domain Configuration**
7. **Email Services** (DKIM setup)

## Prerequisites

### Required Tools

- AWS CLI configured with appropriate permissions
- Terraform (managed via mise)
- Ansible (managed via mise)
- OpenVPN client
- Git access to repository

### Required Permissions

Your AWS user/role needs permissions for:

- VPC and networking resources
- EC2 instances and security groups
- Route53 DNS management
- Certificate Manager (ACM)
- ECS, ECR, and Application Load Balancer
- RDS PostgreSQL
- ElastiCache (Redis/Valkey)
- Secrets Manager
- Cognito User Pools
- IAM roles and policies

### Setup Local Development Environment

Follow the [Development Environment Setup](./ENVIRONMENT_SETUP.md) guide first to install required tools.

## Step-by-Step Setup

### Phase 1: Global Infrastructure

Global infrastructure includes shared resources like S3 buckets for Terraform state and ECR repositories.

```bash
# Navigate to global Terraform
cd infrastructure/terraform/global

# Initialize Terraform
terraform init

# Review the plan
terraform plan

# Apply global infrastructure
terraform apply
```

**What this creates:**

- S3 bucket for Terraform state storage
- DynamoDB table for Terraform state locking
- ECR repositories for container images
- Shared IAM roles and policies

### Phase 2: Environment Infrastructure (Initial)

⚠️ **Important:** This step will partially fail - this is expected due to dependencies.

```bash
# Navigate to your target environment
cd infrastructure/terraform/environments/dev  # or staging/production

# Copy example variables
cp terraform.tfvars.example terraform.tfvars

# Edit terraform.tfvars with your environment-specific values
# Pay attention to:
# - VPC CIDR blocks
# - Domain names
# - Instance sizes
# - Enable/disable features
```

```bash
# Initialize Terraform
terraform init

# Review the plan
terraform plan

# Apply infrastructure (this will fail on some resources)
terraform apply
```

**Expected failures:**

- RDS database password creation (requires VPN access)
- Some ECS service configurations
- Database-dependent resources

**What this creates successfully:**

- VPC and networking components
- Security groups
- EC2 instance for VPN server
- Route53 hosted zone
- Initial load balancer
- S3 buckets

### Phase 3: VPN Infrastructure Setup

The VPN server is needed to securely access the database and complete the setup.

```bash
# Navigate to Ansible directory
cd infrastructure/ansible

# Update inventory with the new EC2 instance
./scripts/update-vpn-inventory.sh dev  # or your environment
```

```bash
# Test initial connection to the VPN server
./scripts/test-connection.sh development
```

If the connection fails, check:

- Security groups allow SSH (port 22) from your IP
- SSH key is correctly configured
- EC2 instance is running

```bash
# Deploy OpenVPN server
ansible-playbook site.yml -i inventories/development/hosts.yml

# This will:
# - Install and configure OpenVPN server
# - Generate CA certificates
# - Configure firewall rules
# - Set up logging and monitoring
```

### Phase 4: VPN Client Setup

```bash
# Generate VPN client certificates
ansible-playbook playbooks/manage-vpn-clients.yml -i inventories/development/hosts.yml

# Download client configuration
# The .ovpn file will be in infrastructure/ansible/inventories/client_configs/
```

**Install and connect VPN client:**

1. Install OpenVPN client on your local machine
2. Import the generated `.ovpn` file
3. Connect to the VPN

**Verify VPN connection:**

```bash
# You should be able to ping internal resources
ping <internal-database-ip>

# Test database connectivity (if RDS is running)
psql -h <db-endpoint> -U postgres -d greenroom
```

### Phase 5: Complete Infrastructure Setup

With VPN connected, you can now complete the infrastructure setup.

```bash
# Navigate back to Terraform environment
cd infrastructure/terraform/environments/dev

# Apply again to complete the setup
terraform plan
terraform apply
```

**What this completes:**

- RDS database with proper password management
- Database initialization
- ECS services and task definitions
- Target groups and load balancer configuration
- Secrets Manager setup
- ElastiCache cluster
- Application-specific configurations

### Phase 6: HTTPS and Domain Configuration

```bash
# Enable HTTPS with SSL certificates
cd infrastructure/terraform
./scripts/enable_https.sh dev us-east-2  # adjust region as needed
```

**This script will:**

- Create SSL certificates via AWS Certificate Manager
- Configure load balancer HTTPS listeners
- Set up host-based routing rules
- Configure Cognito custom domain
- Update DNS records

**If the script fails:**

- Check that target groups exist: `terraform output api_target_group_arn`
- Verify load balancer is running
- Ensure Route53 hosted zone is properly configured

### Phase 7: Email Services (DKIM Setup)

```bash
# Configure DKIM for email sending
./scripts/setup_dkim.sh dev
```

**This configures:**

- SES domain verification
- DKIM signing keys
- DNS records for email authentication
- SPF and DMARC records

## Verification and Testing

### Infrastructure Verification

```bash
# Check Terraform outputs
cd infrastructure/terraform/environments/dev
terraform output

# Verify key resources are created:
# - VPC and subnets
# - Load balancer and target groups
# - RDS database
# - ECS clusters and services
# - Route53 records
```

### Application Verification

```bash
# Check ECS services
aws ecs list-services --cluster greenroom-web-dev-cluster
aws ecs list-services --cluster greenroom-api-dev-cluster

# Check service health
aws ecs describe-services --cluster greenroom-web-dev-cluster --services greenroom-web-dev-ecs-app
```

### DNS and SSL Verification

```bash
# Test DNS resolution
nslookup app.greenroom-dev.tabletoplabs.studio
nslookup api.greenroom-dev.tabletoplabs.studio

# Test HTTPS endpoints
curl -I https://app.greenroom-dev.tabletoplabs.studio
curl -I https://api.greenroom-dev.tabletoplabs.studio/health
```

## Troubleshooting Common Issues

### Terraform State Conflicts

```bash
# If you encounter state conflicts
terraform refresh
terraform plan

# For persistent issues, you may need to import existing resources
terraform import <resource_type>.<resource_name> <resource_id>
```

### ECS Service Deployment Issues

```bash
# Check ECS service events
aws ecs describe-services --cluster <cluster-name> --services <service-name>

# Check task definitions
aws ecs list-task-definitions --family-prefix greenroom

# Check container logs
aws logs describe-log-groups --log-group-name-prefix /ecs/
```

### Database Connection Issues

```bash
# Verify VPN connection
ping <database-endpoint>

# Check security groups
aws ec2 describe-security-groups --group-ids <db-security-group-id>

# Test database connection
psql -h <endpoint> -U postgres -d greenroom
```

### SSL Certificate Issues

```bash
# Check certificate status
aws acm list-certificates --region us-east-2

# Check DNS validation records
aws route53 list-resource-record-sets --hosted-zone-id <zone-id>
```

## Environment-Specific Considerations

### Development Environment

- Smaller instance sizes for cost savings
- Backup retention: 1-3 days
- Single NAT gateway
- Deletion protection disabled
- VPN access from team IPs

### Staging Environment

- Production-like sizing
- Backup retention: 7 days
- Multiple NAT gateways for HA
- Deletion protection enabled
- Limited VPN access

### Production Environment

- Full production sizing
- Backup retention: 30+ days
- Multi-AZ deployments
- Enhanced monitoring and alerting
- Strict access controls

## Security Best Practices

1. **VPN Access**: Always connect via VPN before accessing internal resources
2. **SSH Keys**: Use environment-specific SSH keys
3. **Secrets Management**: Never store secrets in code - use AWS Secrets Manager
4. **Network Isolation**: Database and application subnets are private
5. **Certificate Management**: Use AWS Certificate Manager for SSL/TLS
6. **Access Logging**: Enable detailed logging for all services

## Cost Optimization

- Use appropriate instance sizes for each environment
- Enable auto-scaling for development environments
- Consider using spot instances for non-critical workloads
- Set up billing alerts
- Regularly review and clean up unused resources

## Next Steps

After successful environment setup:

1. Deploy application code via CI/CD pipeline
2. Configure monitoring and alerting
3. Set up backup and disaster recovery procedures
4. Document environment-specific procedures
5. Train team on environment access and maintenance

## Support

For issues during setup:

1. Check AWS CloudFormation/CloudWatch logs
2. Review Terraform state and outputs
3. Verify Ansible playbook execution logs
4. Consult team documentation in Slack #infrastructure channel

---

**Environment Setup Checklist:**

- [ ] Global Terraform applied successfully
- [ ] Environment Terraform initial run completed
- [ ] VPN server deployed and configured
- [ ] VPN client connected successfully
- [ ] Environment Terraform completed
- [ ] HTTPS and SSL certificates configured
- [ ] DKIM and email services set up
- [ ] All services verified and accessible
- [ ] Monitoring and alerting configured
- [ ] Team access documented and tested
