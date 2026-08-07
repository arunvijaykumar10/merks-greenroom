# VPN Module (SSM Access Only)

This Terraform module creates a secure VPN server on AWS using an EC2 instance running Ubuntu LTS on ARM-based Graviton processors. The server is designed to serve as a jump host with access to private DNS zones and is ready for Ansible-based VPN configuration.

## 🔒 **SECURITY FIRST: SSM-Only Access**

This module implements a **zero-SSH attack surface** design:

- ✅ **NO SSH keys generated or stored**
- ✅ **NO SSH port exposed to internet**
- ✅ **AWS SSM Session Manager access only**
- ✅ **IAM-controlled access permissions**
- ✅ **Only OpenVPN port exposed publicly**

## Features

- **ARM-based EC2 Instance**: Uses t4g.micro (Graviton) for cost-effective performance
- **Latest Ubuntu LTS**: Automatically selects the latest Ubuntu 22.04 LTS ARM64 AMI
- **SSM Session Manager**: Secure shell access through AWS SSM (no SSH keys required)
- **DNS Integration**: Integrates with Route53 for CNAME record creation
- **Private DNS Access**: Configured to resolve private Route53 zones for jump host functionality
- **Enhanced Security**: Zero SSH attack surface, UFW firewall, automatic security updates
- **GP3 EBS Storage**: Optimized storage with encryption enabled
- **IAM Integration**: Proper IAM roles for AWS service access and DevOps team permissions
- **Ansible Ready**: Pre-configured `vpn-admin` user and setup directory for automated deployment
- **OpenVPN Ready**: Configurable port and protocol for OpenVPN installation

## Architecture

```
Internet → [Route53 CNAME] → [Public Subnet] → [VPN Server] → [Private Subnets/Services]
                ↓                              ↓
        vpn.yourdomain.com → EC2 Public IP   SSM Session Manager
                                              (IAM-controlled access)
```

## Usage

### Basic Configuration

```hcl
module "vpn" {
  source = "../../modules/vpn"

  environment     = "dev"
  project_name    = "myproject"
  organization    = "myorg"
  common_tags     = local.tags

  # Network configuration
  vpc_id           = module.networking.vpc_id
  public_subnet_id = module.networking.public_subnet_ids[0]

  # OpenVPN configuration
  openvpn_port     = 1443
  openvpn_protocol = "udp"
}
```

### Advanced Configuration with DevOps Access

```hcl
module "vpn" {
  source = "../../modules/vpn"

  environment     = "production"
  project_name    = "myproject"
  organization    = "myorg"
  common_tags     = local.tags

  # Network configuration
  vpc_id           = module.networking.vpc_id
  public_subnet_id = module.networking.public_subnet_ids[0]

  # Instance configuration
  instance_type      = "t4g.small"
  root_volume_size   = 30
  root_volume_iops   = 3000

  # OpenVPN configuration
  openvpn_port       = 1443
  openvpn_protocol   = "udp"

  # SSM Access Control
  devops_group_name  = "DevOps"  # Existing IAM group for team access
  ssm_bucket_name    = "my-company-ssm-files"  # Optional S3 bucket for file transfers
}
```

## Variables

| Name | Description | Type | Default | Required |
|------|-------------|------|---------|:--------:|
| environment | Environment name (dev, staging, production) | `string` | n/a | yes |
| project_name | Name of the project | `string` | n/a | yes |
| organization | Organization name | `string` | n/a | yes |
| common_tags | Common tags to apply to all resources | `map(string)` | `{}` | no |
| vpc_id | VPC ID where the VPN server will be deployed | `string` | n/a | yes |
| public_subnet_id | Public subnet ID where the VPN server will be deployed | `string` | n/a | yes |
| instance_type | EC2 instance type (must be ARM-based) | `string` | `"t4g.micro"` | no |
| root_volume_size | Size of the root EBS volume in GB | `number` | `20` | no |
| root_volume_iops | IOPS for the root EBS volume | `number` | `3000` | no |
| root_volume_throughput | Throughput for the root EBS volume in MB/s | `number` | `125` | no |
| openvpn_port | Port for OpenVPN server (non-standard for security) | `number` | `1443` | no |
| openvpn_protocol | Protocol for OpenVPN (udp or tcp) | `string` | `"udp"` | no |
| devops_group_name | Name of existing DevOps IAM group for SSM access | `string` | `""` | no |
| ssm_bucket_name | S3 bucket for SSM file transfers (optional) | `string` | `""` | no |

## Outputs

| Name | Description |
|------|-------------|
| instance_id | ID of the VPN server EC2 instance (for SSM connection) |
| public_ip | Public IP address of the VPN server (for OpenVPN clients) |
| private_ip | Private IP address of the VPN server |
| public_dns | Public DNS name of the VPN server (for OpenVPN clients) |
| security_group_id | ID of the VPN server security group |
| ssm_connection_command | AWS CLI command to connect via SSM Session Manager |
| ssm_connection_info | Complete SSM connection information including console URL |
| access_method | Method used to access the VPN server ("SSM Session Manager") |
| security_notes | Important security information about the VPN server |
| openvpn_port | OpenVPN server port |
| openvpn_protocol | OpenVPN server protocol |
| openvpn_connection_info | OpenVPN connection information for client configuration |
| devops_ssm_policy_arn | ARN of the DevOps SSM access policy (if created) |

## Post-Deployment Steps

### 1. Connect to the VPN Server via SSM

After deployment, connect to the VPN server using AWS SSM Session Manager:

```bash
# Get the instance ID from Terraform outputs
terraform output vpn_instance_id

# Connect via SSM (requires AWS CLI and appropriate IAM permissions)
aws ssm start-session --target i-1234567890abcdef0

# Alternative: Use AWS Console
# Navigate to: EC2 Console → Instances → Select VPN instance → Connect → Session Manager
```

**🔐 Access Requirements:**

- AWS CLI configured with appropriate credentials
- IAM permissions for SSM Session Manager
- No SSH keys required or generated

### 2. Access Information

```bash
# View connection info from Terraform outputs
terraform output vpn_ssm_connection_info
terraform output vpn_security_notes

# Example output:
# {
#   "command" = "aws ssm start-session --target i-1234567890abcdef0"
#   "console_url" = "https://us-east-1.console.aws.amazon.com/systems-manager/session-manager/i-1234567890abcdef0"
#   "instance_id" = "i-1234567890abcdef0"
#   "region" = "us-east-1"
# }
```

### 3. Configure VPN with Ansible

The server comes pre-configured with basic security hardening and a `vpn-admin` user ready for Ansible deployment:

```bash
# Once connected via SSM, switch to vpn-admin user
sudo su - vpn-admin

# Check setup directory
ls -la /opt/vpn-setup/
```

Use your Ansible playbooks to install and configure OpenVPN or other VPN solutions. The server includes:

- `vpn-admin` user with passwordless sudo
- `/opt/vpn-setup` directory for configuration files
- Basic security hardening and firewall configuration
- IP forwarding enabled for VPN routing

### 4. OpenVPN Port Configuration

The security group automatically allows traffic on the configured OpenVPN port (default: 1443/UDP):

```bash
# Check current firewall status
sudo ufw status

# OpenVPN port will be opened by Ansible during VPN configuration
# No manual firewall changes needed for the OpenVPN port
```

## Security Features

### 🛡️ **Zero SSH Attack Surface**

- **No SSH port exposure**: Security group blocks all SSH traffic from internet
- **No SSH keys**: No private keys stored locally or in cloud
- **SSM-only access**: All administrative access through AWS IAM-controlled SSM

### 🔐 **Access Control**

- **IAM-based authentication**: All access controlled by AWS IAM policies
- **DevOps team integration**: Optional automatic policy attachment to existing groups
- **Least privilege**: Instance role has minimal required permissions
- **Audit trail**: All SSM sessions logged and auditable

### 🏰 **Defense in Depth**

- **Encrypted storage**: EBS volumes encrypted at rest
- **Automatic updates**: Security patches applied automatically
- **Minimal exposure**: Only OpenVPN port exposed to internet
- **Firewall protection**: UFW configured with deny-by-default
- **OS hardening**: SSH hardened (though not exposed) and root login disabled

## Monitoring and Logging

The server includes comprehensive logging and monitoring:

- **CloudWatch Agent**: System metrics and log collection
- **SSM Session Logs**: All session activity logged
- **System Logs**: Available in `/var/log/vpn-setup.log`
- **Security Events**: Authentication and access logging

## DevOps Team Access

### Automatic Team Access Setup

If you specify a `devops_group_name`, the module automatically:

1. Creates an IAM policy allowing SSM access to VPN servers
2. Attaches the policy to your existing DevOps group
3. Grants access only to instances tagged with `SSMManaged = "true"`

```hcl
module "vpn" {
  # ... other configuration ...

  devops_group_name = "DevOps"  # Your existing IAM group
}
```

### Manual Access Setup

For custom access control, grant these permissions to users/roles:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["ssm:StartSession"],
      "Resource": ["arn:aws:ec2:*:*:instance/*"],
      "Condition": {
        "StringEquals": {
          "ssm:resourceTag/SSMManaged": "true"
        }
      }
    },
    {
      "Effect": "Allow",
      "Action": [
        "ssm:DescribeInstanceInformation",
        "ssm:DescribeSessions",
        "ssm:GetConnectionStatus"
      ],
      "Resource": "*"
    }
  ]
}
```

## Cost Optimization

- **ARM-based Graviton**: t4g.micro for better price/performance
- **GP3 EBS storage**: Optimized IOPS and throughput settings
- **Minimal resource allocation**: Sized appropriately for VPN/jump host usage
- **No NAT charges**: Instance placed in public subnet (with security hardening)

## Troubleshooting

### SSM Connection Issues

1. **Check IAM permissions**: Ensure user has SSM Session Manager permissions
2. **Verify SSM Agent**: Instance should show "Online" in Systems Manager
3. **AWS CLI configuration**: Ensure AWS CLI is configured with correct region
4. **Instance state**: Verify instance is running and healthy

```bash
# Check SSM agent status
aws ssm describe-instance-information --instance-information-filter-list key=InstanceIds,valueSet=i-1234567890abcdef0

# Test connectivity
aws ssm start-session --target i-1234567890abcdef0
```

### OpenVPN Client Connection Issues

1. **Check security group**: Verify OpenVPN port is allowed
2. **DNS resolution**: Ensure client can resolve VPN server FQDN
3. **Port accessibility**: Test OpenVPN port from client location

```bash
# Test OpenVPN port connectivity
nmap -sU -p 1443 vpn.yourdomain.com

# Check from VPN server
sudo netstat -unl | grep 1443
```

### Private DNS Access

The server is configured to use VPC DNS resolver for private zone resolution:

```bash
# Test private DNS resolution (from within SSM session)
nslookup private-service.internal.yourdomain.com
dig @169.254.169.253 private-service.internal.yourdomain.com
```

## Migration from SSH-based Access

If migrating from SSH-based infrastructure:

1. **Deploy new SSM-enabled server** using this module
2. **Configure Ansible** for SSM connection (see Ansible documentation)
3. **Test all administrative workflows** via SSM
4. **Destroy old SSH-based infrastructure** once validated
5. **Update team procedures** for SSM-based access

## Integration with Existing Infrastructure

This module integrates seamlessly with existing infrastructure:

- **VPC Integration**: Requires existing VPC with public subnets
- **Route53 Integration**: Works with existing Route53 configurations
- **IAM Integration**: Respects existing IAM group structures
- **Naming Conventions**: Follows project standards for resource naming
- **Tagging Strategy**: Applies consistent tags across all resources

## Best Practices

### 🔒 **Security**

- Use dedicated IAM groups for VPN access
- Regularly audit SSM session logs
- Enable CloudTrail for SSM API calls
- Use non-standard OpenVPN ports
- Implement least-privilege access policies

### 🛠️ **Operations**

- Test SSM connectivity before destroying SSH alternatives
- Document team access procedures for SSM
- Monitor SSM agent health and connectivity
- Backup VPN configurations and certificates

### 💡 **Cost Management**

- Use appropriate instance sizing for workload
- Monitor CloudWatch usage and costs
- Clean up unused resources and logs
- Consider reserved instances for production

This module provides a foundation for secure, scalable VPN infrastructure with modern AWS best practices.
