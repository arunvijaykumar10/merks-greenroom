# Ansible Infrastructure Management

This directory contains Ansible configuration for managing the Greenroom infrastructure, following enterprise best practices for scalability and maintainability.

## Quick Start

### Prerequisites

```bash
# Install Ansible
pip3 install ansible

# Install required collections
ansible-galaxy collection install -r collections/requirements.yml
```

### Deploy OpenVPN Server

```bash
# 1. Update inventory with instance ID from Terraform
cd infrastructure/ansible
./scripts/update-vpn-inventory.sh

# 2. Test SSM connection
./scripts/test-connection.sh

# 3. Deploy to development environment (uses SSM automatically)
mise exec -- ansible-playbook playbooks/deploy-openvpn.yml

# Alternative: Specify inventory explicitly
mise exec -- ansible-playbook -i inventories/development/hosts.yml playbooks/deploy-openvpn.yml
```

## Directory Structure

```
ansible/
├── ansible.cfg                 # Ansible configuration
├── inventories/                # Environment-specific inventories
│   ├── development/
│   │   ├── hosts.yml          # Development servers
│   │   └── group_vars/        # Development variables
│   ├── staging/               # Staging environment
│   └── production/            # Production environment
├── group_vars/                # Global group variables
│   ├── all/                   # Variables for all hosts
│   └── vpn_servers/           # VPN server specific variables
├── roles/                     # Custom Ansible roles
│   └── openvpn/              # OpenVPN server role
├── playbooks/                # Ansible playbooks
│   ├── site.yml              # Main site-wide playbook
│   └── deploy-openvpn.yml    # OpenVPN specific deployment
└── collections/              # External dependencies
    └── requirements.yml      # Required collections
```

## Playbooks

### Main Playbooks

- **`site.yml`**: Master playbook that configures all infrastructure
- **`deploy-openvpn.yml`**: Specific OpenVPN server deployment and verification

### Usage Examples

```bash
# Deploy everything
ansible-playbook playbooks/site.yml

# Deploy only OpenVPN
ansible-playbook playbooks/deploy-openvpn.yml

# Target specific environment
ansible-playbook -i inventories/production/hosts.yml playbooks/site.yml

# Limit to specific hosts
ansible-playbook playbooks/deploy-openvpn.yml --limit vpn_servers

# Dry run (check mode)
ansible-playbook playbooks/deploy-openvpn.yml --check

# Verbose output
ansible-playbook playbooks/deploy-openvpn.yml -vvv
```

## OpenVPN Role

The OpenVPN role provides a complete, production-ready OpenVPN server setup with:

### Features

- **Easy-RSA PKI Management**: Automated certificate authority and certificate generation
- **Secure Configuration**: Modern ciphers, TLS authentication, and security best practices
- **Split Tunneling Support**: Routes only VPC traffic through VPN, internet traffic stays local
- **Firewall Integration**: Automatic iptables configuration for VPN traffic
- **Client Management**: Automated client certificate generation and configuration
- **Monitoring**: Health checks, logging, and status monitoring
- **Service Management**: Systemd integration with automatic startup

### Configuration

Key variables (see `roles/openvpn/defaults/main.yml` for full list):

```yaml
# Basic settings
openvpn_port: 1443  # Non-standard port for security
openvpn_protocol: "udp"
openvpn_network: "10.8.0.0"
openvpn_netmask: "255.255.255.0"

# Split tunneling configuration
openvpn_split_tunneling: true
openvpn_redirect_gateway: false  # false = split tunneling, true = full tunneling
openvpn_vpn_routes:
  - "10.0.0.0 255.255.0.0"  # Only route VPC traffic through VPN

# Security
openvpn_cipher: "AES-256-GCM"
openvpn_auth: "SHA256"
openvpn_tls_auth: true

# Client limits
openvpn_max_clients: 100
```

### Client Management

```bash
# Generate client certificate on server
sudo /etc/openvpn/easy-rsa/easyrsa gen-req client1 nopass
sudo /etc/openvpn/easy-rsa/easyrsa sign-req client client1

# Download client configuration
scp -i vpn-key.pem ubuntu@vpn-server:/etc/openvpn/clients/client1.ovpn ./
```

## Development Environment

### VPN Server Configuration

The development VPN server is configured with:

- **Server**: `vpn.greenroom-dev.tabletoplabs.studio`
- **Network**: `10.8.0.0/24` (VPN clients)
- **Access**: Private VPC networks (`10.0.0.0/16`)
- **DNS**: VPC DNS resolver for internal name resolution
- **Ports**: UDP/1443 (OpenVPN - non-standard for security), TCP/22 (SSH)
- **Tunneling**: Split tunneling enabled (only VPC traffic routed through VPN)

### Split Tunneling Configuration

The VPN is configured for **split tunneling** by default, which means:

✅ **Traffic routed through VPN:**

- VPC private networks (`10.0.0.0/16`)
- AWS metadata service (`169.254.169.253`)
- VPN network itself (`10.8.0.0/24`)

✅ **Traffic routed directly (not through VPN):**

- Internet websites and services
- Local network access
- External APIs and services

**Benefits:**

- **Better Performance**: Internet traffic doesn't go through VPN
- **Reduced Bandwidth**: Only necessary traffic uses VPN
- **Local Access**: Can still access local printers, file shares, etc.
- **Compliance**: Sensitive internal traffic is secured

**To enable full tunneling** (route all traffic through VPN):

```yaml
# In group_vars/vpn_servers.yml
openvpn_redirect_gateway: true
openvpn_split_tunneling: false
```

### SSM Access (Secure, No SSH Required)

The VPN server uses AWS SSM Session Manager for secure access instead of SSH:

```bash
# Update inventory with current instance ID from Terraform
./scripts/update-vpn-inventory.sh

# Connect to VPN server via SSM
aws ssm start-session --target i-08fc8eb0a1e9bc0bf

# Test Ansible connection via SSM
./scripts/test-connection.sh

# Run Ansible against VPN server (uses SSM automatically)
mise exec -- ansible vpn_servers -i inventories/development/hosts.yml -m ping
```

**Benefits of SSM Access:**

- 🔒 **No SSH keys** to manage or rotate
- 🛡️ **No SSH port** exposed to internet
- 🔐 **IAM-controlled access** with audit trails
- 📊 **Session logging** in CloudTrail
- 🌐 **Works from anywhere** with AWS credentials

## Security Considerations

### SSM Session Manager Access

- **Zero SSH attack surface**: No SSH port or keys exposed
- **IAM-controlled access**: Permissions managed through AWS IAM policies
- **Session auditing**: All sessions logged in AWS CloudTrail
- **No credential management**: Uses AWS credentials/roles for authentication
- **Instance-level permissions**: Access controlled by `SSMManaged` tag and IAM policies

### Certificate Management

- CA and server certificates have 10-year validity
- Client certificates can be revoked using CRL
- TLS authentication provides additional security layer

### Firewall Rules

- Default deny policy for incoming traffic
- **Only OpenVPN (port 1443) exposed to internet** - no SSH access
- Non-standard OpenVPN port for security through obscurity
- NAT configured for VPN client traffic
- IP forwarding enabled for routing
- **SSM access through AWS infrastructure** (no external ports needed)

## Monitoring and Troubleshooting

### Service Status

```bash
# Check OpenVPN service
systemctl status openvpn@server

# View logs
journalctl -u openvpn@server -f

# Check connected clients
cat /var/log/openvpn/openvpn-status.log
```

### Network Diagnostics

```bash
# Test VPN port
nc -u vpn-server 1194

# Check routing
ip route show

# Verify iptables rules
iptables -L -n -v
iptables -t nat -L -n -v
```

### Common Issues

1. **Service won't start**: Check configuration syntax with `openvpn --config /etc/openvpn/server.conf --test-crypto`
2. **Clients can't connect**: Verify firewall rules and port accessibility
3. **No internet access**: Check NAT rules and IP forwarding
4. **DNS issues**: Verify pushed DNS servers and routing

## Integration with Terraform

This Ansible configuration is designed to work with the Terraform infrastructure:

1. **Terraform** provisions the EC2 instance and generates SSH keys
2. **Ansible** configures the server and installs OpenVPN
3. **Inventory** is automatically generated from Terraform outputs

### Workflow

```bash
# 1. Deploy infrastructure
cd ../terraform/environments/dev
terraform apply

# 2. Configure servers
cd ../../ansible
ansible-playbook playbooks/deploy-openvpn.yml

# 3. Generate client certificates (manual)
ansible-playbook playbooks/generate-client.yml -e client_name=john_doe
```

## Split Tunneling Configuration

### Configuration Variables

Key variables for controlling split tunneling behavior:

```yaml
# Split tunneling control
openvpn_split_tunneling: true          # Enable split tunneling features
openvpn_redirect_gateway: false        # false = split tunnel, true = full tunnel
openvpn_route_vpn_traffic_only: true   # Only route specified networks

# Routes that go through VPN
openvpn_vpn_routes:
  - "10.0.0.0 255.255.0.0"        # AWS VPC CIDR
  - "172.16.0.0 255.240.0.0"      # Additional private networks
  - "192.168.0.0 255.255.0.0"     # Local networks (if needed)

# DNS configuration for VPN
openvpn_push_dns:
  - "10.0.0.2"                    # VPC DNS for internal resolution
```

### Testing Split Tunneling

After connecting to VPN, verify split tunneling is working:

```bash
# Check your current public IP (should be your local IP, not VPN)
curl -4 ifconfig.me

# Test VPC access (should work through VPN)
nslookup db.greenroom-dev.internal
ping 10.0.1.100

# Test internet access (should be direct, not through VPN)
traceroute 8.8.8.8  # Should not go through VPN server

# Check routing table
route -n  # Linux
netstat -rn  # macOS
```

### Troubleshooting Split Tunneling

**Problem**: Can't access internal resources

```bash
# Check if VPN routes are installed
route -n | grep 10.0.0.0

# Verify DNS resolution
nslookup db.greenroom-dev.internal
```

**Problem**: Internet traffic going through VPN

```bash
# Check for redirect-gateway in server config
sudo grep "redirect-gateway" /etc/openvpn/server.conf

# Should not see redirect-gateway when split tunneling is enabled
```

**Problem**: No internet access when connected

```bash
# Check if route-nopull is working in client
grep "route-nopull" client.ovpn

# Verify default route
route -n | grep "^0.0.0.0"
```

## Best Practices

### Variable Management

- Use environment-specific inventories
- Keep secrets in encrypted vault files
- Use descriptive variable names with role prefixes

### Playbook Design

- Use specific, focused playbooks for different tasks
- Include pre_tasks and post_tasks for verification
- Use blocks for error handling and recovery

### Role Development

- Follow single responsibility principle
- Use proper task organization and includes
- Implement proper error handling and idempotency

### Testing

```bash
# Syntax check
ansible-playbook playbooks/deploy-openvpn.yml --syntax-check

# Dry run
ansible-playbook playbooks/deploy-openvpn.yml --check

# Limit scope for testing
ansible-playbook playbooks/deploy-openvpn.yml --limit development
```

## Contributing

When adding new functionality:

1. Follow the established directory structure
2. Use proper variable naming conventions
3. Add appropriate documentation
4. Test in development environment first
5. Update this README with new features

## Support

For issues with this Ansible configuration:

1. Check the troubleshooting section
2. Review Ansible logs for specific errors
3. Verify Terraform infrastructure is properly deployed
4. Contact the DevOps team for assistance
