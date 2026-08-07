#!/bin/bash
# Development Environment Setup Script
# This script sets up the development environment using mise

set -e

echo "🚀 Setting up Greenroom development environment..."

# Check if mise is installed
if ! command -v mise &> /dev/null; then
    echo "❌ mise is not installed. Please install mise first:"
    echo "   https://mise.jdx.dev/getting-started.html"
    echo ""
    echo "Quick install:"
    echo "  curl https://mise.jdx.dev/install.sh | sh"
    echo "  echo 'eval \"\$(mise activate bash)\"' >> ~/.bashrc"
    echo "  source ~/.bashrc"
    exit 1
fi

echo "✅ mise is installed"

# Install tools from .mise.toml
echo "📦 Installing tools from .mise.toml..."
mise install

# Trust the mise configuration
echo "🔒 Trusting mise configuration..."
mise trust

# Ensure pip packages are installed (fallback if mise pip: syntax doesn't work)
echo "🐍 Ensuring Python packages are installed..."
mise exec -- pip3 install ansible ansible-lint yamllint boto3 netaddr --upgrade --quiet

# Verify installations
echo "🔍 Verifying installations..."

echo -n "  Node.js: "
mise exec -- node --version

echo -n "  Ruby: "
mise exec -- ruby --version

echo -n "  Python: "
mise exec -- python3 --version

echo -n "  Ansible: "
mise exec -- ansible --version | head -1

echo -n "  Ansible Lint: "
if mise exec -- ansible-lint --version 2>/dev/null; then
    echo "✅ Installed"
else
    echo "⚠️  Installing ansible-lint..."
    mise exec -- pip3 install ansible-lint
    echo -n "  Ansible Lint: "
    mise exec -- ansible-lint --version
fi

echo -n "  YAML Lint: "
if mise exec -- yamllint --version 2>/dev/null; then
    echo "✅ Installed"
else
    echo "⚠️  Installing yamllint..."
    mise exec -- pip3 install yamllint
    echo -n "  YAML Lint: "
    mise exec -- yamllint --version
fi

echo -n "  Boto3: "
if mise exec -- python3 -c "import boto3; print(f'✅ {boto3.__version__}')" 2>/dev/null; then
    echo "✅ Installed"
else
    echo "⚠️  Installing boto3..."
    mise exec -- pip3 install boto3
    echo -n "  Boto3: "
    mise exec -- python3 -c "import boto3; print(f'✅ {boto3.__version__}')"
fi

# Install Ansible collections
echo "📚 Installing Ansible collections..."
cd infrastructure/ansible
mise exec -- ansible-galaxy collection install -r collections/requirements.yml

# Set up SSH key permissions (if exists)
SSH_KEY_PATH="../../terraform/environments/dev/ttl-greenroom-dev-vpn-key.pem"
if [[ -f "$SSH_KEY_PATH" ]]; then
    echo "🔐 Setting SSH key permissions..."
    chmod 600 "$SSH_KEY_PATH"
else
    echo "ℹ️  SSH key not found at $SSH_KEY_PATH (will be created by Terraform)"
fi

cd ../..

echo ""
echo "✅ Development environment setup complete!"
echo ""
echo "Available commands:"
echo "  mise list                     # Show installed tools"
echo "  mise outdated                 # Check for updates"
echo "  mise upgrade                  # Update tools"
echo ""
echo "Ansible commands:"
echo "  cd infrastructure/ansible"
echo "  mise exec -- ansible --version             # Verify Ansible installation"
echo "  mise exec -- ansible-playbook --help       # Ansible playbook help"
echo "  ./scripts/test-connection.sh               # Test VPN server connection"
echo ""
echo "Next steps:"
echo "  1. Deploy infrastructure: cd infrastructure/terraform/environments/dev && terraform apply"
echo "  2. Deploy OpenVPN: cd infrastructure/ansible && mise exec -- ansible-playbook playbooks/deploy-openvpn.yml"
echo ""
echo "💡 Troubleshooting:"
echo "  - If commands not found: use 'mise exec -- <command>'"
echo "  - Check tool status: mise list"
echo "  - Reinstall tools: mise install"
echo "  - Update tools: mise upgrade"