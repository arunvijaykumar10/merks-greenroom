# VPN Client Management

This document provides comprehensive instructions for managing OpenVPN client certificates and understanding VPN security access patterns.

## Table of Contents

- [Quick Start](#quick-start)
- [Adding New VPN Clients](#adding-new-vpn-clients)
- [Removing VPN Clients](#removing-vpn-clients)
- [VPN Security Access Model](#vpn-security-access-model)
- [Granting Access to New Resources](#granting-access-to-new-resources)
- [Troubleshooting](#troubleshooting)
- [Security Best Practices](#security-best-practices)

## Quick Start

### Prerequisites

- Ansible installed and configured
- AWS CLI configured with appropriate permissions
- Access to the VPN server via AWS SSM Session Manager

### Current VPN Clients

Current authorized VPN clients are defined in `group_vars/all/developers.yml`:

```yaml
openvpn_clients:
  - mps
  - santosh
  - michael
```

## Adding New VPN Clients

### Step 1: Add User to Configuration

1. **Edit the developers file:**

   ```bash
   cd infrastructure/ansible
   vim group_vars/all/developers.yml
   ```

2. **Add the new username to the list:**

   ```yaml
   openvpn_clients:
     - mps
     - santosh
     - michael
     - new_developer  # Add new user here
   ```

### Step 2: Generate Client Certificate

1. **Run the VPN client management playbook:**

   ```bash
   mise exec -- ansible-playbook -i inventories/development playbooks/manage-vpn-clients.yml
   ```

2. **The playbook will automatically:**
   - Generate a new client certificate and private key
   - Create a unified `.ovpn` configuration file
   - Store the `.ovpn` file in `inventories/client_configs/`

### Step 3: Distribute Client Configuration

1. **Locate the generated .ovpn file:**

   ```bash
   ls inventories/client_configs/
   # You should see: new_developer.ovpn
   ```

2. **Securely distribute the .ovpn file** to the new user:
   - Use encrypted email, secure file sharing, or direct transfer
   - **Never commit .ovpn files to version control**
   - The file contains private keys and should be treated as sensitive

### Step 4: Client Setup Instructions

Provide the new user with these setup instructions:

1. **Install OpenVPN Client:**
   - **Windows/Mac**: OpenVPN Connect or Tunnelblick
   - **Linux**: `sudo apt install openvpn` or equivalent
   - **Mobile**: Official OpenVPN Connect app

2. **Import Configuration:**
   - Import the provided `.ovpn` file into their OpenVPN client
   - No additional configuration needed

3. **Connect and Test:**
   - Connect to the VPN
   - Test access to internal resources (e.g., `ping db.greenroom-dev.internal`)

## Removing VPN Clients

### Step 1: Remove User from Configuration

1. **Edit the developers file:**

   ```bash
   vim group_vars/all/developers.yml
   ```

2. **Remove the username from the list:**

   ```yaml
   openvpn_clients:
     - mps
     - santosh
     # michael removed
   ```

### Step 2: Revoke Client Certificate

1. **Run the VPN client management playbook:**

   ```bash
   mise exec -- ansible-playbook -i inventories/development playbooks/manage-vpn-clients.yml
   ```

2. **The playbook will automatically:**
   - Revoke the client's certificate
   - Update the Certificate Revocation List (CRL)
   - Prevent future connections using that certificate

### Step 3: Clean Up

1. **Remove the local .ovpn file:**

   ```bash
   rm inventories/client_configs/michael.ovpn
   ```

2. **Notify the user** that their VPN access has been revoked

## VPN Security Access Model

### 🔐 Current VPN Server Access

The VPN server security group has **explicit access** to the following AWS resources:

#### ✅ **Automatically Granted Access:**

1. **ECS Services (API & App):**
   - API Security Group: `ecs-api` (ports 3000, 22)
   - App Security Group: `ecs-app` (ports 3000, 22)
   - **Access Pattern**: VPN server → ECS tasks

2. **RDS PostgreSQL Database:**
   - Database Security Group: `rds` (port 5432)
   - **Access Pattern**: VPN server → PostgreSQL
   - **Internal DNS**: `db.greenroom-dev.internal`

3. **ElastiCache Valkey:**
   - Cache Security Group: `elasticache` (port 6379)
   - **Access Pattern**: VPN server → Valkey cache
   - **Internal DNS**: `cache.greenroom-dev.internal`

4. **VPC Network Access:**
   - Full access to VPC CIDR: `10.0.0.0/16`
   - Public and private subnets
   - Internal DNS resolution via `10.0.0.2`

#### 🚫 **Resources Requiring Explicit Access:**

- **New AWS Services** (Lambda, S3, etc.)
- **Additional Databases** or data stores
- **Third-party services** in the VPC
- **Custom security groups** not configured for VPN access

### 🌐 VPN Client Access Model

VPN clients inherit access through the VPN server with **split tunneling**:

```yaml
# Only internal traffic routed through VPN
Routes:
  - "10.0.0.0/16"        # VPC CIDR (all internal resources)
  - "10.8.0.0/24"        # VPN client network

# DNS Configuration
Primary DNS:   "10.0.0.2"    # VPC DNS resolver
Fallback DNS:  "8.8.8.8"     # Google DNS for external queries
```

**What VPN clients can access:**

- ✅ All ECS services (API & App)
- ✅ RDS PostgreSQL database
- ✅ ElastiCache Valkey
- ✅ Internal DNS resolution
- ✅ Any service with VPN security group access
- ❌ Internet traffic (goes direct, not through VPN)

## Granting Access to New Resources

When you deploy new AWS resources that should be accessible via VPN, you **must explicitly grant access**.

### For Terraform-Managed Resources

#### Option 1: Add VPN Security Group to Resource

```hcl
# Example: New RDS instance
resource "aws_db_instance" "new_database" {
  # ... other configuration ...

  vpc_security_group_ids = [
    aws_security_group.database.id,
    var.vpn_security_group_id  # Add VPN access
  ]
}
```

#### Option 2: Add VPN Access to Resource Security Group

```hcl
# Example: Allow VPN access to new service
resource "aws_security_group_rule" "vpn_to_new_service" {
  type                     = "ingress"
  from_port               = 5432
  to_port                 = 5432
  protocol                = "tcp"
  source_security_group_id = var.vpn_security_group_id
  security_group_id       = aws_security_group.new_service.id
}
```

#### Option 3: Update Module Variables

For existing modules, add VPN support:

```hcl
# In module call
module "new_service" {
  source = "../../modules/new-service"

  # ... other variables ...
  vpn_security_group_id = var.enable_vpn ? module.vpn[0].security_group_id : null
}
```

### For Manual AWS Resources

If you create resources outside Terraform:

```bash
# Get VPN security group ID
VPN_SG_ID=$(terraform output -raw vpn_security_group_id)

# Add ingress rule to target security group
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxxxxxx \
  --protocol tcp \
  --port 5432 \
  --source-group $VPN_SG_ID
```

### Verification

After granting access, test from a VPN-connected client:

```bash
# Test database connectivity
nc -zv db.greenroom-dev.internal 5432

# Test new service connectivity
nc -zv new-service.greenroom-dev.internal 8080

# Check DNS resolution
nslookup new-service.greenroom-dev.internal
```

## Troubleshooting

### Common Issues

#### 1. Certificate Generation Fails

**Error**: `CA certificate not found`

**Solution**:

```bash
# Re-run the main VPN deployment to ensure CA is set up
mise exec -- ansible-playbook -i inventories/development playbooks/deploy-openvpn.yml
```

#### 2. Client Cannot Connect

**Symptoms**: Connection timeouts, authentication failures

**Debugging Steps**:

```bash
# Check VPN server status
aws ssm start-session --target i-xxxxxxxxx

# On VPN server:
sudo systemctl status openvpn-server@server
sudo journalctl -u openvpn-server@server -f

# Check client logs in OpenVPN client application
```

#### 3. Client Connects but Cannot Access Resources

**Symptoms**: VPN connects, but internal services unreachable

**Debugging Steps**:

```bash
# Test DNS resolution
nslookup db.greenroom-dev.internal

# Test connectivity to known working service
nc -zv db.greenroom-dev.internal 5432

# Check routing table
route -n  # Linux/Mac
route print  # Windows
```

#### 4. New Resource Not Accessible

**Symptoms**: Existing resources work, new resources don't

**Check**:

- Verify VPN security group has been granted access to the new resource
- Confirm security group rules are applied correctly
- Test connectivity from VPN server itself

### Debug Commands

#### On VPN Server (via SSM)

```bash
# View connected clients
sudo cat /var/log/openvpn/openvpn-status.log

# Test connectivity to resources
ping db.greenroom-dev.internal
nc -zv cache.greenroom-dev.internal 6379

# Check iptables rules
sudo iptables -L -n -v
```

#### From VPN Client

```bash
# Test routing
traceroute db.greenroom-dev.internal

# Verify VPN interface
ifconfig tun0  # Linux/Mac
ipconfig  # Windows

# Test DNS
dig @10.0.0.2 db.greenroom-dev.internal
```

## Security Best Practices

### 🔐 Certificate Management

1. **Secure Distribution:**
   - Never email .ovpn files unencrypted
   - Use secure file sharing (encrypted)
   - Consider in-person distribution for sensitive environments

2. **Regular Rotation:**
   - Rotate client certificates annually or when team members leave
   - Maintain Certificate Revocation List (CRL) hygiene

3. **Access Auditing:**
   - Regularly review `developers.yml` for accuracy
   - Monitor VPN connection logs
   - Remove unused certificates promptly

### 🛡️ Access Control

1. **Principle of Least Privilege:**
   - Only grant VPN access to necessary resources
   - Don't automatically grant VPN access to all new services
   - Regular access reviews

2. **Resource-Specific Access:**
   - Consider separate VPN servers for different environments
   - Use security group rules to limit access by service type
   - Document access patterns clearly

3. **Monitoring:**
   - Monitor VPN connection logs
   - Set up alerts for unusual access patterns
   - Regular security group audits

### 📋 Operational Security

1. **Documentation:**
   - Keep this document updated with new procedures
   - Document any custom access patterns
   - Maintain team contact information

2. **Backup:**
   - Ensure CA certificates are backed up securely
   - Document recovery procedures
   - Test certificate revocation procedures

3. **Compliance:**
   - Regular access reviews
   - Change management for VPN modifications
   - Incident response procedures for compromised certificates

## Current Access Summary

**VPN Clients**: 3 active (mps, santosh, michael)
**VPN Server**: `vpn.greenroom-dev.tabletoplabs.studio:1443`
**Client Network**: `10.8.0.0/24`
**Accessible Resources**:

- ✅ ECS API Services (`ecs-api` security group)
- ✅ ECS App Services (`ecs-app` security group)
- ✅ RDS PostgreSQL (`db.greenroom-dev.internal:5432`)
- ✅ ElastiCache Valkey (`cache.greenroom-dev.internal:6379`)
- ✅ Full VPC network (`10.0.0.0/16`)

**⚠️ Important**: When adding new AWS resources, remember to explicitly grant VPN security group access if VPN connectivity is required!
