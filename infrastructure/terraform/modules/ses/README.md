# SES Module

This module provides comprehensive Amazon SES (Simple Email Service) configuration with domain verification, DKIM authentication, and DNS record management.

## Features

- **Domain Identity Verification**: Automatic domain verification in SES
- **DKIM Configuration**: Three DKIM tokens with automatic CNAME record creation
- **Mail From Domain**: Custom mail from domain setup
- **DNS Records**: Automatic creation of all required DNS records
- **Email Authentication**: SPF, DMARC, and DKIM records for maximum deliverability

## DNS Records Created

| Record Type | Name | Purpose |
|-------------|------|---------|
| TXT | `_amazonses.yourdomain.com` | Domain verification |
| CNAME | `[token]._domainkey.yourdomain.com` | DKIM authentication (3 records) |
| TXT | `_amazonses.mail.yourdomain.com` | Mail from verification |
| TXT | `yourdomain.com` | SPF record |
| TXT | `mail.yourdomain.com` | SPF record for mail from domain |
| TXT | `_dmarc.yourdomain.com` | DMARC policy |
| MX | `yourdomain.com` | Email receiving (optional) |

## Usage

### Basic Configuration

```hcl
module "ses" {
  source = "../../modules/ses"

  environment     = "production"
  project_name    = "myapp"
  organization    = "mycompany"
  common_tags     = local.tags

  # Domain configuration
  domain_name = "example.com"
  route53_zone_id = module.route53.public_zone_id

  # DNS configuration
  dns_ttl = 300

  # Email authentication records
  create_mx_record = true
  create_spf_record = true
  create_dmarc_record = true
  dmarc_policy = "v=DMARC1; p=quarantine; rua=mailto:dmarc@example.com; ruf=mailto:dmarc@example.com; sp=quarantine; adkim=r; aspf=r;"
}
```

### Environment-Specific Examples

#### Development Environment

```hcl
module "ses" {
  source = "../../modules/ses"

  environment     = "dev"
  project_name    = "greenroom"
  organization    = "tabletoplabs"
  common_tags     = local.tags

  domain_name = "greenroom-dev.tabletoplabs.studio"
  route53_zone_id = module.route53.public_zone_id

  # Minimal configuration for dev
  create_mx_record = false  # No email receiving
  create_spf_record = true
  create_dmarc_record = true
  dmarc_policy = "v=DMARC1; p=none; rua=mailto:dmarc@greenroom-dev.tabletoplabs.studio;"
}
```

#### Production Environment

```hcl
module "ses" {
  source = "../../modules/ses"

  environment     = "production"
  project_name    = "greenroom"
  organization    = "tabletoplabs"
  common_tags     = local.tags

  domain_name = "greenroom.com"
  route53_zone_id = module.route53.public_zone_id

  # Full production configuration
  create_mx_record = true   # Enable email receiving
  create_spf_record = true
  create_dmarc_record = true
  dmarc_policy = "v=DMARC1; p=reject; rua=mailto:dmarc@greenroom.com; ruf=mailto:dmarc@greenroom.com; sp=reject; adkim=r; aspf=r;"
}
```

## Variables

| Name | Description | Type | Default | Required |
|------|-------------|------|---------|:--------:|
| environment | Environment name | `string` | n/a | yes |
| project_name | Name of the project | `string` | n/a | yes |
| organization | Organization name | `string` | n/a | yes |
| common_tags | Common tags to apply | `map(string)` | `{}` | no |
| domain_name | Domain name for SES | `string` | n/a | yes |
| route53_zone_id | Route53 hosted zone ID | `string` | n/a | yes |
| dns_ttl | TTL for DNS records | `number` | `300` | no |
| create_mx_record | Create MX record for receiving | `bool` | `false` | no |
| create_spf_record | Create SPF records | `bool` | `true` | no |
| create_dmarc_record | Create DMARC record | `bool` | `true` | no |
| dmarc_policy | DMARC policy string | `string` | See default | no |

## Outputs

| Name | Description |
|------|-------------|
| domain_identity_arn | ARN of the SES domain identity |
| domain_identity_verification_status | Verification status of the domain |
| dkim_tokens | DKIM tokens for the domain |
| dkim_verification_status | DKIM verification status |
| mail_from_domain | Mail from domain |
| mail_from_verification_status | Mail from verification status |
| domain_name | Domain name |

## Verification Process

After deployment, the following verification process occurs:

1. **Domain Verification** (24-72 hours)
   - SES creates a verification token
   - TXT record is created in Route53
   - SES automatically verifies the domain

2. **DKIM Verification** (24-72 hours)
   - Three DKIM tokens are generated
   - CNAME records are created for each token
   - SES verifies each DKIM token

3. **Mail From Verification** (24-72 hours)
   - Mail from domain is verified
   - TXT record is created for verification

## Monitoring

### Check Verification Status

```bash
# Check domain verification
terraform output ses_domain_identity_verification_status

# Check DKIM verification
terraform output ses_dkim_verification_status

# Check mail from verification
terraform output ses_mail_from_verification_status
```

### AWS CLI Commands

```bash
# Check SES identity status
aws ses get-identity-verification-attributes --identities example.com

# Check DKIM status
aws ses get-identity-dkim-attributes --identities example.com

# Check mail from status
aws ses get-identity-mail-from-domain-attributes --identities example.com
```

## DNS Record Verification

After deployment, verify these DNS records exist:

```bash
# Domain verification
dig TXT _amazonses.example.com

# DKIM records (replace with actual tokens)
dig CNAME [token1]._domainkey.example.com
dig CNAME [token2]._domainkey.example.com
dig CNAME [token3]._domainkey.example.com

# Mail from verification
dig TXT _amazonses.mail.example.com

# SPF records
dig TXT example.com
dig TXT mail.example.com

# DMARC record
dig TXT _dmarc.example.com

# MX record (if enabled)
dig MX example.com
```

## Security Best Practices

1. **SPF Policy**: Always include `include:amazonses.com` in your SPF record
2. **DKIM**: Use all three DKIM tokens for maximum deliverability
3. **DMARC**: Start with `p=none` and gradually move to `p=reject`
4. **Monitoring**: Set up DMARC reporting to monitor email authentication

## Troubleshooting

### Common Issues

1. **DNS Propagation**: Allow 24-48 hours for DNS changes to propagate
2. **Verification Delays**: SES verification can take up to 72 hours
3. **SPF Conflicts**: Ensure no conflicting SPF records exist
4. **DMARC Policy**: Start with monitoring mode before enforcing

### Verification Commands

```bash
# Check if DNS records are properly configured
nslookup -type=TXT _amazonses.example.com
nslookup -type=CNAME [token]._domainkey.example.com
nslookup -type=TXT example.com
nslookup -type=TXT _dmarc.example.com

# Check SES status via AWS CLI
aws ses get-identity-verification-attributes --identities example.com
```

## Cost Considerations

- **SES Domain Verification**: Free
- **DKIM Configuration**: Free
- **DNS Records**: Standard Route53 pricing
- **Email Sending**: Pay per email sent
- **Email Receiving**: Pay per email received (if MX records enabled)

## Dependencies

- Route53 hosted zone must exist
- AWS SES service must be available in the region
- Appropriate IAM permissions for SES and Route53
