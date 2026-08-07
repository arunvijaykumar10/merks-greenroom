#!/bin/bash
# Test Ansible SSM Connection to VPN Server
# Usage: ./scripts/test-connection.sh [environment]

set -e

ENVIRONMENT=${1:-development}

# Get script directory and set paths relative to script location
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANSIBLE_DIR="$(dirname "$SCRIPT_DIR")"
INFRA_ROOT="$(dirname "$ANSIBLE_DIR")"
PROJECT_ROOT="$(dirname "$INFRA_ROOT")"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔧 Testing Ansible SSM connection to $ENVIRONMENT environment...${NC}"
echo -e "${YELLOW}📂 Script location: $SCRIPT_DIR${NC}"
echo -e "${YELLOW}📂 Ansible directory: $ANSIBLE_DIR${NC}"

# Check if ansible directory exists
if [ ! -d "$ANSIBLE_DIR" ]; then
    echo -e "${RED}❌ Ansible directory not found: $ANSIBLE_DIR${NC}"
    echo -e "${YELLOW}💡 Expected structure:${NC}"
    echo -e "   Project Root:      $PROJECT_ROOT"
    echo -e "   Infrastructure:    $INFRA_ROOT"
    echo -e "   Ansible Dir:       $ANSIBLE_DIR"
    echo -e "   Script Dir:        $SCRIPT_DIR"
    exit 1
fi

cd "$ANSIBLE_DIR"

# Check if inventory exists
INVENTORY="inventories/$ENVIRONMENT/hosts.yml"
if [[ ! -f "$INVENTORY" ]]; then
    echo -e "${RED}❌ Error: Inventory file $INVENTORY not found${NC}"
    echo -e "${YELLOW}💡 Run: ./scripts/update-vpn-inventory.sh${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Found inventory: $INVENTORY${NC}"

# Check if AWS CLI is available and configured
echo -e "${BLUE}🔍 Checking AWS CLI configuration...${NC}"
if ! command -v aws &> /dev/null; then
    echo -e "${RED}❌ AWS CLI not found. Please install AWS CLI.${NC}"
    exit 1
fi

# Test AWS credentials
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}❌ AWS credentials not configured or invalid.${NC}"
    echo -e "${YELLOW}💡 Run: aws configure${NC}"
    exit 1
fi

echo -e "${GREEN}✅ AWS CLI configured${NC}"

# Check for SSM plugin
echo -e "${BLUE}🔍 Checking for AWS Session Manager plugin...${NC}"
if ! command -v session-manager-plugin &> /dev/null; then
    echo -e "${YELLOW}⚠️  AWS Session Manager plugin not found${NC}"
    echo -e "${YELLOW}💡 Install from: https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-working-with-install-plugin.html${NC}"
fi

# Get instance ID from inventory
INSTANCE_ID=$(grep -E "^\s+i-[a-zA-Z0-9]+:" "$INVENTORY" | head -1 | sed 's/[[:space:]]*\([^:]*\):.*/\1/')

if [[ -z "$INSTANCE_ID" ]]; then
    echo -e "${RED}❌ Could not find instance ID in inventory${NC}"
    echo -e "${YELLOW}💡 Run: ./scripts/update-vpn-inventory.sh${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Found instance ID: $INSTANCE_ID${NC}"

# Test basic connectivity with SSM
echo -e "${BLUE}1️⃣  Testing SSM connectivity...${NC}"
mise exec -- ansible vpn_servers -i "$INVENTORY" -m ping

# Check if we can gather facts
echo -e "${BLUE}2️⃣  Gathering system facts via SSM...${NC}"
mise exec -- ansible vpn_servers -i "$INVENTORY" \
    -m setup -a "filter=ansible_distribution*"

# Check uptime
echo -e "${BLUE}3️⃣  Checking server uptime via SSM...${NC}"
mise exec -- ansible vpn_servers -i "$INVENTORY" \
    -m command -a "uptime"

# Test privilege escalation
echo -e "${BLUE}4️⃣  Testing sudo access...${NC}"
mise exec -- ansible vpn_servers -i "$INVENTORY" \
    -m command -a "whoami" --become

# Check SSM agent status
echo -e "${BLUE}5️⃣  Checking SSM agent status...${NC}"
mise exec -- ansible vpn_servers -i "$INVENTORY" \
    -m systemd -a "name=snap.amazon-ssm-agent.amazon-ssm-agent.service"

echo -e "${GREEN}✅ SSM connection test completed successfully!${NC}"
echo ""
echo -e "${BLUE}🚀 Next steps:${NC}"
echo -e "  ${GREEN}• Deploy OpenVPN: mise exec -- ansible-playbook playbooks/deploy-openvpn.yml${NC}"
echo -e "  ${GREEN}• Check syntax: mise exec -- ansible-playbook playbooks/deploy-openvpn.yml --syntax-check${NC}"
echo -e "  ${GREEN}• Dry run: mise exec -- ansible-playbook playbooks/deploy-openvpn.yml --check${NC}"
echo ""
echo -e "${YELLOW}📝 Note: All connections use AWS SSM Session Manager (no SSH keys required)${NC}"