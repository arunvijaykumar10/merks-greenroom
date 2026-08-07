# Ansible Installation Guide

## Prerequisites

### macOS Installation

```bash
# Install Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Python 3 and pip
brew install python3

# Install Ansible
pip3 install ansible

# Verify installation
ansible --version
```

### Ubuntu/Debian Installation

```bash
# Update package list
sudo apt update

# Install Python 3 and pip
sudo apt install python3 python3-pip

# Install Ansible
pip3 install ansible

# Add to PATH (if needed)
echo 'export PATH=$PATH:~/.local/bin' >> ~/.bashrc
source ~/.bashrc

# Verify installation
ansible --version
```

### Alternative: Using pip directly

```bash
# Install Ansible using pip (works on any system with Python)
pip3 install ansible

# Install additional collections
ansible-galaxy collection install -r collections/requirements.yml
```

## Quick Verification

Once Ansible is installed, verify the setup:

```bash
# Check syntax of playbooks
ansible-playbook playbooks/deploy-openvpn.yml --syntax-check

# List inventory
ansible-inventory -i inventories/development/hosts.yml --list

# Test connection to VPN server
./scripts/test-connection.sh development
```

## Troubleshooting

### Command not found

If you get `command not found` errors:

```bash
# Find where ansible is installed
which ansible

# Add to PATH if needed
export PATH=$PATH:~/.local/bin
```

### SSH Connection Issues

If you can't connect to the VPN server:

```bash
# Test direct SSH connection first
ssh -i ../../terraform/environments/dev/ttl-greenroom-dev-vpn-key.pem \
    ubuntu@vpn.greenroom-dev.tabletoplabs.studio

# Check if key has correct permissions
chmod 600 ../../terraform/environments/dev/ttl-greenroom-dev-vpn-key.pem
```

### Collection Installation

If Ansible collections are missing:

```bash
# Install required collections
ansible-galaxy collection install -r collections/requirements.yml

# List installed collections
ansible-galaxy collection list
```
