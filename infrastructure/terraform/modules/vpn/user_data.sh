#!/bin/bash

# =============================================================================
# VPN Server Initial Setup - SSM Access Only
# =============================================================================

# Update system
apt-get update && apt-get upgrade -y

# Set hostname
hostnamectl set-hostname ${hostname}
echo "127.0.1.1 ${hostname}" >> /etc/hosts

# Install essential packages
apt-get install -y \
    curl \
    wget \
    htop \
    vim \
    git \
    unattended-upgrades \
    ufw \
    awscli \
    python3 \
    python3-pip \
    jq

# =============================================================================
# Mise and Python Bootstrap (for Ansible compatibility)
# =============================================================================

echo "$(date): Starting mise and Python 3.13.5 installation..." >> /var/log/vpn-setup.log

# Install mise via official apt repository (much cleaner than GitHub downloads)
echo "$(date): Adding mise apt repository..." >> /var/log/vpn-setup.log
wget -qO - https://mise.jdx.dev/gpg-key.pub | gpg --dearmor | tee /etc/apt/keyrings/mise-archive-keyring.gpg 1> /dev/null
echo "deb [signed-by=/etc/apt/keyrings/mise-archive-keyring.gpg] https://mise.jdx.dev/deb stable main" | tee /etc/apt/sources.list.d/mise.list

# Update package list and install mise
apt-get update

# Try apt installation first
if apt-get install -y mise; then
    echo "$(date): Mise installed successfully via apt" >> /var/log/vpn-setup.log
else
    echo "$(date): Apt installation failed, trying GitHub download fallback..." >> /var/log/vpn-setup.log

    # Fallback: Download latest mise binary from GitHub
    MISE_VERSION="v2025.7.27"  # Latest version as of script creation
    MISE_URL="https://github.com/jdx/mise/releases/download/$${MISE_VERSION}/mise-$${MISE_VERSION}-linux-arm64"

    cd /tmp
    if wget -O mise "$MISE_URL"; then
        chmod +x mise
        mv mise /usr/local/bin/mise
        echo "$(date): Mise installed successfully via GitHub fallback" >> /var/log/vpn-setup.log
    else
        echo "$(date): ERROR - Both apt and GitHub installation failed" >> /var/log/vpn-setup.log
        exit 1
    fi
fi

# Set up mise for ubuntu user
export UBUNTU_HOME="/home/ubuntu"
export MISE_CONFIG_DIR="$UBUNTU_HOME/.local/share/mise"
export MISE_DATA_DIR="$UBUNTU_HOME/.local/share/mise"

# Create mise directories with proper ownership
mkdir -p "$MISE_CONFIG_DIR"
mkdir -p "$UBUNTU_HOME/.config/mise"
chown -R ubuntu:ubuntu "$UBUNTU_HOME/.local"
chown -R ubuntu:ubuntu "$UBUNTU_HOME/.config"

# Create mise configuration
cat > "$UBUNTU_HOME/.config/mise/config.toml" << EOF
[tools]
python = "3.13.5"

[settings]
experimental = false
EOF

chown ubuntu:ubuntu "$UBUNTU_HOME/.config/mise/config.toml"

# Trust the mise configuration (prevents security warnings)
sudo -u ubuntu bash -c "
    export MISE_CONFIG_DIR='$MISE_CONFIG_DIR'
    export MISE_DATA_DIR='$MISE_DATA_DIR'
    export PATH='/usr/local/bin:$PATH'
    cd '$UBUNTU_HOME'

    # Trust the configuration files
    mise trust '$UBUNTU_HOME/.config/mise/config.toml'
"

echo "$(date): Mise configuration trusted successfully" >> /var/log/vpn-setup.log

# Install Python 3.13.5 as ubuntu user
echo "$(date): Installing Python 3.13.5 via mise..." >> /var/log/vpn-setup.log
sudo -u ubuntu bash -c "
    export MISE_CONFIG_DIR='$MISE_CONFIG_DIR'
    export MISE_DATA_DIR='$MISE_DATA_DIR'
    export PATH='/usr/local/bin:$PATH'
    cd '$UBUNTU_HOME'

    # Install Python 3.13.5
    mise install python@3.13.5
    mise global python@3.13.5

    # Verify installation
    mise exec python@3.13.5 -- python3 --version
"

# Create mise shell initialization for ubuntu user
cat > /etc/profile.d/mise.sh << 'EOF'
#!/bin/bash
# Mise shell initialization for ubuntu user
if [[ "$USER" == "ubuntu" ]]; then
    export MISE_CONFIG_DIR="/home/ubuntu/.local/share/mise"
    export MISE_DATA_DIR="/home/ubuntu/.local/share/mise"
    export PATH="/usr/local/bin:$PATH"

    # Initialize mise if available
    if command -v mise >/dev/null 2>&1; then
        eval "$(mise activate bash)"
    fi
fi
EOF

chmod +x /etc/profile.d/mise.sh

# Verify Python 3.13.5 is available
if sudo -u ubuntu bash -c "export MISE_CONFIG_DIR='$MISE_CONFIG_DIR' && export PATH='/usr/local/bin:$PATH' && mise exec python@3.13.5 -- python3 --version"; then
    echo "$(date): Python 3.13.5 installed successfully via mise" >> /var/log/vpn-setup.log
else
    echo "$(date): WARNING - Python 3.13.5 installation via mise failed" >> /var/log/vpn-setup.log
fi

# =============================================================================
# Security Configuration (SSM-based, no SSH)
# =============================================================================

# Configure automatic security updates
echo 'Unattended-Upgrade::Automatic-Reboot "false";' >> /etc/apt/apt.conf.d/50unattended-upgrades
systemctl enable unattended-upgrades

# Configure UFW firewall (no SSH access, only outbound and OpenVPN port later)
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
# Note: OpenVPN port will be opened by Ansible during VPN configuration
ufw --force enable

# Disable SSH password authentication and root login for extra security
# (even though SSH port is not exposed via security group)
sed -i 's/#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/#PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl restart sshd

# =============================================================================
# AWS SSM Agent Configuration
# =============================================================================

# Ensure SSM agent is installed and running (should be pre-installed on Ubuntu 20.04+)
if ! systemctl is-active --quiet amazon-ssm-agent; then
    # Install SSM agent if not present
    snap install amazon-ssm-agent --classic
fi

# Enable and start SSM agent
systemctl enable snap.amazon-ssm-agent.amazon-ssm-agent.service
systemctl start snap.amazon-ssm-agent.amazon-ssm-agent.service

# Verify SSM agent is running
sleep 5
if systemctl is-active --quiet snap.amazon-ssm-agent.amazon-ssm-agent.service; then
    echo "$(date): SSM agent is running successfully" >> /var/log/vpn-setup.log
else
    echo "$(date): WARNING - SSM agent failed to start" >> /var/log/vpn-setup.log
fi

# =============================================================================
# Monitoring and Logging
# =============================================================================

# Install AWS CloudWatch agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/arm64/latest/amazon-cloudwatch-agent.deb
dpkg -i amazon-cloudwatch-agent.deb
rm amazon-cloudwatch-agent.deb

# =============================================================================
# Network Configuration
# =============================================================================

# Configure DNS resolver to use VPC DNS for private zones
echo "DNS=169.254.169.253" >> /etc/systemd/resolved.conf
echo "Domains=~ec2.internal ~compute-1.internal" >> /etc/systemd/resolved.conf
systemctl restart systemd-resolved

# Enable IP forwarding (required for VPN routing)
echo 'net.ipv4.ip_forward=1' >> /etc/sysctl.conf
sysctl -p

# =============================================================================
# User Configuration
# =============================================================================

# Create a non-root user for VPN administration (accessible via SSM)
useradd -m -s /bin/bash vpn-admin
usermod -aG sudo vpn-admin

# Set up sudo without password for vpn-admin (secure since SSM access is IAM-controlled)
echo "vpn-admin ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/vpn-admin

# =============================================================================
# System Configuration
# =============================================================================

# Set timezone to UTC
timedatectl set-timezone UTC

# Enable and configure NTP
systemctl enable systemd-timesyncd
systemctl start systemd-timesyncd

# =============================================================================
# VPN Preparation
# =============================================================================

# Create directory for VPN configuration and Ansible scripts
mkdir -p /opt/vpn-setup
chown vpn-admin:vpn-admin /opt/vpn-setup

# Create a welcome message for SSM sessions
cat > /etc/motd << 'EOF'
================================================================================
          🔒 SECURE VPN SERVER - SSM ACCESS ONLY 🔒
================================================================================

🎯 Purpose: OpenVPN Server for secure network access
🔐 Access: AWS SSM Session Manager only (no SSH access)
🛡️  Security: Only OpenVPN port exposed to internet
👤 Admin User: vpn-admin (use 'sudo su - vpn-admin' if needed)
📁 VPN Config: /opt/vpn-setup/
🎛️  Management: Configured via Ansible automation

⚠️  IMPORTANT SECURITY NOTES:
   • No SSH access - Use AWS SSM Session Manager only
   • IAM permissions required for console access
   • All administrative tasks via SSM sessions
   • OpenVPN port is the only internet-exposed service

📚 Documentation: Check project README for SSM connection instructions

EOF

# =============================================================================
# Completion Logging
# =============================================================================

# Log completion with SSM access information
cat >> /var/log/vpn-setup.log << EOF
$(date): VPN server initial setup completed successfully
$(date): Access Method: AWS SSM Session Manager only
$(date): Admin User: vpn-admin
$(date): Next Steps:
  1. Connect via: aws ssm start-session --target $(curl -s http://169.254.169.254/latest/meta-data/instance-id)
  2. Run Ansible playbook to configure OpenVPN
  3. Generate client certificates and configurations
$(date): SSM Agent Status: $(systemctl is-active snap.amazon-ssm-agent.amazon-ssm-agent.service)
EOF

echo "$(date): VPN server initial setup completed - SSM access ready" >> /var/log/cloud-init.log