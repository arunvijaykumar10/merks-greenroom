# Greenroom Infrastructure Scripts

This directory contains scripts for managing Greenroom infrastructure components.

## HTTPS Enablement

### Overview

The Greenroom infrastructure uses a two-phase deployment approach to avoid circular dependencies between ACM certificates and load balancers:

1. **Phase 1**: Terraform creates HTTP-only load balancer with host-based routing
2. **Phase 2**: Script creates SSL certificate and enables HTTPS termination

### Usage

#### Step 1: Deploy Infrastructure with Terraform

```bash
cd infrastructure/terraform/environments/dev
terraform plan
terraform apply
```

This creates:

- ✅ Application Load Balancer (HTTP only)
- ✅ Target groups for frontend and API
- ✅ Route53 hosted zone and DNS records
- ✅ ECS services with host-based routing on port 80
- ✅ All other infrastructure (RDS, ElastiCache, etc.)

#### Step 2: Enable HTTPS with Script

```bash
cd infrastructure/terraform/scripts
./enable_https.sh dev us-east-2
```

This configures:

- ✅ Creates wildcard SSL certificate: `*.greenroom-dev.tabletoplabs.studio`
- ✅ Adds HTTPS listener (port 443) to load balancer
- ✅ Configures SSL termination at load balancer
- ✅ Sets up host-based routing on HTTPS:
  - `api.greenroom-dev.tabletoplabs.studio` → API service
  - `app.greenroom-dev.tabletoplabs.studio` → Frontend service
- ✅ Updates HTTP listener to redirect to HTTPS
- ✅ Creates Cognito custom domain: `auth.greenroom-dev.tabletoplabs.studio`
- ✅ Sets up Route53 CNAME for Cognito CloudFront distribution

### Final Configuration

After both phases complete:

```
HTTP (80):  Redirects to HTTPS
HTTPS (443): Host-based routing with SSL termination
  ├── api.greenroom-dev.tabletoplabs.studio → API ECS service (port 3000)
  ├── app.greenroom-dev.tabletoplabs.studio → Frontend ECS service (port 3000)
  └── auth.greenroom-dev.tabletoplabs.studio → Cognito User Pool (CloudFront)
```

### Script Features

The `enable_https.sh` script includes:

- ✅ **Idempotent**: Safe to run multiple times
- ✅ **Smart detection**: Finds existing certificates and listeners
- ✅ **Automatic validation**: Waits for certificate DNS validation
- ✅ **Error handling**: Comprehensive error checking and reporting
- ✅ **Progress feedback**: Colored output and status updates

### Prerequisites

- AWS CLI configured with appropriate permissions
- `jq` installed for JSON parsing
- Terraform applied successfully in target environment
- Route53 hosted zone exists and is accessible

### Environment Support

The script supports multiple environments:

```bash
# Development environment (default)
./enable_https.sh dev us-east-2

# Staging environment
./enable_https.sh staging us-east-2

# Production environment
./enable_https.sh production us-east-1
```

### Troubleshooting

#### Certificate Validation Issues

If certificate validation fails:

1. Check Route53 hosted zone permissions
2. Verify domain ownership
3. Check DNS propagation: `dig _acme-challenge.greenroom-dev.tabletoplabs.studio`

#### Load Balancer Issues

If HTTPS listener creation fails:

1. Verify load balancer exists and is active
2. Check AWS CLI permissions for ELBv2
3. Ensure certificate is in ISSUED status

#### Missing Terraform Outputs

If script reports missing outputs:

1. Ensure Terraform apply completed successfully
2. Check Terraform state: `terraform show`
3. Verify you're in the correct environment directory

## Route 53 Delegation Setup

### Overview

When creating a new Route 53 hosted zone for a subdomain (e.g., `greenroom-dev.tabletoplabs.studio`), you need to update the delegation records in the parent domain's hosted zone to point to the new zone's name servers.

### Usage

```bash
cd infrastructure/terraform/scripts
./setup_route53_delegation.sh -p ttl-sandbox -s greenroom-dev.tabletoplabs.studio
```

For automation/CI environments:

```bash
./setup_route53_delegation.sh -p ttl-sandbox -s greenroom-dev.tabletoplabs.studio --auto-approve
```

**Parameters:**

- `-p, --delegation-profile`: AWS profile for the parent domain account (required)
- `-s, --subdomain`: Full subdomain name (required)
- `-z, --parent-zone-id`: Parent zone ID (auto-detected if not provided)
- `-e, --environment`: Environment (default: dev)
- `-t, --ttl`: TTL for NS records (default: 300)
- `-y, --auto-approve`: Skip confirmation prompts (useful for automation)

**What it does:**

1. Extracts parent domain from subdomain (e.g., `tabletoplabs.studio` from `greenroom-dev.tabletoplabs.studio`)
2. Auto-detects the parent domain's Route 53 zone ID using the delegation profile
3. Retrieves NS servers from the newly created subdomain zone via Terraform output
4. Updates delegation records in the parent zone to point to the subdomain's NS servers

**Note:** This script requires permissions in both AWS accounts - the subdomain account (current) and the parent domain account (delegation profile).

### Other Scripts

- `setup_dkim.sh` - Configure DKIM for SES email
- `check_dkim_status.sh` - Verify DKIM configuration
- `add_developer.sh` - Add new developer IAM accounts
- `bootstrap.sh` - Initial infrastructure setup
