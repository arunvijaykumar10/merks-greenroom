# Development Environment Setup

This document describes how to set up your local development environment for the Greenroom project using `mise` for tool version management.

## Overview

We use [mise](https://mise.jdx.dev/) to manage development tool versions across the team. This ensures everyone has the same versions of:

- **Node.js** (for client applications)
- **Ruby** (for Rails API)
- **Python 3** (for infrastructure automation)
- **Ansible** (for server configuration)
- **Ansible Lint & YAML Lint** (for code quality)

## Quick Setup

### 1. Install mise

```bash
# Install mise
curl https://mise.jdx.dev/install.sh | sh

# Add to your shell profile
echo 'eval "$(mise activate bash)"' >> ~/.bashrc  # for bash
echo 'eval "$(mise activate zsh)"' >> ~/.zshrc    # for zsh

# Reload shell
source ~/.bashrc  # or ~/.zshrc
```

### 2. Set up project environment

```bash
# Clone and enter project directory
git clone <repository-url>
cd greenroom

# Run setup script
./scripts/setup-dev-env.sh
```

## Manual Setup (Alternative)

If you prefer to set up manually:

```bash
# Install tools from .mise.toml
mise install

# Trust the configuration
mise trust

# Install Ansible collections
cd infrastructure/ansible
ansible-galaxy collection install -r collections/requirements.yml
cd ../..
```

## Verification

After setup, verify your environment:

```bash
# Check tool versions
mise list

# Verify Ansible
mise exec -- ansible --version
mise exec -- ansible-lint --version

# Test Ansible connection (if infrastructure is deployed)
cd infrastructure/ansible
./scripts/test-connection.sh development
```

## Environment Variables

The `.mise.toml` configuration sets up these environment variables:

- `ANSIBLE_CONFIG`: Points to project Ansible configuration
- `ANSIBLE_ROLES_PATH`: Points to project Ansible roles
- `ANSIBLE_COLLECTIONS_PATH`: Points to project Ansible collections
- `PIP_REQUIRE_VIRTUALENV`: Allows global pip installs for Ansible

## Tool Versions

Current tool versions (defined in `.mise.toml`):

```toml
[tools]
node = "22.16.0"
ruby = "3.4.4"
python = "latest"
"pip:ansible" = "latest"
"pip:ansible-lint" = "latest"
"pip:yamllint" = "latest"
```

## Updating Tools

```bash
# Check for outdated tools
mise outdated

# Update all tools
mise upgrade

# Update specific tool
mise install node@latest
```

## Common Issues

### mise not found

```bash
# Make sure mise is in your PATH
which mise

# If not found, re-run activation
eval "$(mise activate bash)"  # or zsh
```

### Ansible not found after installation

```bash
# Verify Python/pip installation
python3 --version
pip3 --version

# Reinstall Ansible packages
mise exec -- pip3 install ansible ansible-lint yamllint --upgrade
```

### Permission denied errors

```bash
# Ensure scripts are executable
chmod +x scripts/setup-dev-env.sh
chmod +x infrastructure/ansible/scripts/test-connection.sh
```

### SSH key issues

```bash
# Set correct permissions on SSH keys
chmod 600 infrastructure/terraform/environments/dev/*.pem
```

## Development Workflow

### Infrastructure Development

```bash
# Work with Terraform
cd infrastructure/terraform/environments/dev
mise exec -- terraform plan
mise exec -- terraform apply

# Work with Ansible
cd infrastructure/ansible
mise exec -- ansible-playbook playbooks/deploy-openvpn.yml

# Or use ansible commands directly (mise is automatically activated in project)
ansible-playbook playbooks/deploy-openvpn.yml
```

### Application Development

```bash
# Client portal (Node.js)
cd apps/client-portal
mise exec -- npm install
mise exec -- npm run dev

# API service (Ruby)
cd services/api
mise exec -- bundle install
mise exec -- rails server

# Lambda functions (Python)
cd lambdas/auth/pre-signup
mise exec -- pip install -r requirements.txt
```

## IDE Configuration

### VS Code

Add to your `.vscode/settings.json`:

```json
{
  "python.defaultInterpreterPath": "~/.local/share/mise/installs/python/latest/bin/python",
  "ansible.python.interpreterPath": "~/.local/share/mise/installs/python/latest/bin/python",
  "yaml.schemas": {
    "https://raw.githubusercontent.com/ansible/ansible-lint/main/src/ansiblelint/schemas/ansible.json#/$defs/playbook": [
      "infrastructure/ansible/playbooks/*.yml",
      "infrastructure/ansible/playbooks/*.yaml"
    ]
  }
}
```

### JetBrains IDEs

1. Go to Settings → Project → Python Interpreter
2. Add interpreter: `~/.local/share/mise/installs/python/latest/bin/python`
3. Configure Ansible support to use the mise Python interpreter

## Team Synchronization

When the team updates tool versions:

```bash
# Pull latest changes
git pull

# Update tools to match .mise.toml
mise install

# Update Ansible collections
cd infrastructure/ansible
ansible-galaxy collection install -r collections/requirements.yml --upgrade
```

## Benefits

Using mise for development environment management provides:

✅ **Consistent Versions**: Everyone uses the same tool versions
✅ **Easy Onboarding**: New team members run one script
✅ **Project Isolation**: Tools are project-specific
✅ **Automatic Switching**: Tools switch when entering project directory
✅ **Environment Variables**: Project-specific configuration
✅ **Cross-Platform**: Works on macOS, Linux, and Windows (WSL)

## Support

If you encounter issues:

1. Check this documentation
2. Run `mise doctor` to diagnose problems
3. Check the [mise documentation](https://mise.jdx.dev/)
4. Ask the team in Slack #development channel
