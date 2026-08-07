#!/bin/bash

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
TERRAFORM_DIR="$(dirname "$SCRIPT_DIR")"

# Default values
TTL=300
ENVIRONMENT="dev"
AUTO_APPROVE=false

# Usage function
usage() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Setup Route 53 delegation for subdomain to point to child zone NS records"
    echo ""
    echo "Required Options:"
    echo "  -p, --delegation-profile PROFILE    AWS profile for the parent domain account"
    echo "  -s, --subdomain SUBDOMAIN           Full subdomain name (e.g., greenroom-dev.tabletoplabs.studio)"
    echo ""
    echo "Optional:"
    echo "  -z, --parent-zone-id ZONE_ID        Zone ID of the parent domain (auto-detected if not provided)"
    echo "  -e, --environment ENV               Environment (default: dev)"
    echo "  -t, --ttl TTL                       TTL for NS records (default: 300)"
    echo "  -y, --auto-approve                  Skip confirmation prompts"
    echo "  -h, --help                          Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 -p ttl-sandbox -s greenroom-dev.tabletoplabs.studio"
    echo "  $0 -p ttl-sandbox -s greenroom-dev.tabletoplabs.studio --auto-approve"
    echo ""
    echo "Note: This script requires Mike's permissions to run successfully."
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -p|--delegation-profile)
            DELEGATION_PROFILE="$2"
            shift 2
            ;;
        -s|--subdomain)
            SUBDOMAIN="$2"
            shift 2
            ;;
        -z|--parent-zone-id)
            PARENT_ZONE_ID="$2"
            shift 2
            ;;
        -e|--environment)
            ENVIRONMENT="$2"
            shift 2
            ;;
        -t|--ttl)
            TTL="$2"
            shift 2
            ;;
        -y|--auto-approve)
            AUTO_APPROVE=true
            shift
            ;;
        -h|--help)
            usage
            exit 0
            ;;
        *)
            echo "Unknown option: $1"
            usage
            exit 1
            ;;
    esac
done

# Check if required arguments are provided
if [ -z "$DELEGATION_PROFILE" ] || [ -z "$SUBDOMAIN" ]; then
    echo "Error: Missing required arguments"
    echo ""
    usage
    exit 1
fi

# Validate environment
VALID_ENVS=("dev" "staging" "production" "prod")
if [[ ! " ${VALID_ENVS[@]} " =~ " ${ENVIRONMENT} " ]]; then
    echo "Error: Invalid environment '$ENVIRONMENT'. Must be one of: ${VALID_ENVS[*]}"
    exit 1
fi

# Normalize environment name (prod -> production for terraform)
if [ "$ENVIRONMENT" = "prod" ]; then
    TERRAFORM_ENV="production"
else
    TERRAFORM_ENV="$ENVIRONMENT"
fi

# Auto-detect parent zone ID if not provided
if [ -z "$PARENT_ZONE_ID" ]; then
    echo "Auto-detecting parent zone ID..."

    # Extract parent domain from subdomain
    # For "greenroom-dev.tabletoplabs.studio", we want "tabletoplabs.studio"
    PARENT_DOMAIN=$(echo "$SUBDOMAIN" | sed 's/^[^.]*\.//')

    if [ -z "$PARENT_DOMAIN" ] || [ "$PARENT_DOMAIN" = "$SUBDOMAIN" ]; then
        echo "Error: Could not extract parent domain from subdomain '$SUBDOMAIN'"
        echo "Subdomain should be in format: subdomain.parentdomain.tld"
        exit 1
    fi

    echo "Parent domain: $PARENT_DOMAIN"

    # Query Route 53 to find the zone ID for the parent domain
    PARENT_ZONE_ID=$(AWS_PROFILE="$DELEGATION_PROFILE" aws route53 list-hosted-zones-by-name \
        --dns-name "$PARENT_DOMAIN" \
        --query "HostedZones[?Name=='${PARENT_DOMAIN}.'].Id" \
        --output text \
        --no-cli-pager 2>/dev/null | sed 's|/hostedzone/||')

    if [ -z "$PARENT_ZONE_ID" ] || [ "$PARENT_ZONE_ID" = "None" ]; then
        echo "Error: Could not find Route 53 zone for parent domain '$PARENT_DOMAIN'"
        echo "Make sure the domain exists in the AWS account for profile '$DELEGATION_PROFILE'"
        echo ""
        echo "Available zones:"
        AWS_PROFILE="$DELEGATION_PROFILE" aws route53 list-hosted-zones \
            --query "HostedZones[].Name" \
            --output table \
            --no-cli-pager 2>/dev/null || echo "Could not list zones"
        exit 1
    fi

    echo "Found parent zone ID: $PARENT_ZONE_ID"
    echo ""
fi

echo "==================================="
echo "Route 53 Delegation Setup"
echo "==================================="
echo "Delegation Profile: $DELEGATION_PROFILE"
echo "Subdomain: $SUBDOMAIN"
if [ -n "$PARENT_DOMAIN" ]; then
    echo "Parent Domain: $PARENT_DOMAIN"
fi
echo "Parent Zone ID: $PARENT_ZONE_ID"
echo "Environment: $ENVIRONMENT"
echo "TTL: $TTL"
echo ""

# Change to the environment directory
ENV_DIR="${TERRAFORM_DIR}/environments/${TERRAFORM_ENV}"
if [ ! -d "$ENV_DIR" ]; then
    echo "Error: Environment directory '$ENV_DIR' does not exist"
    exit 1
fi

cd "$ENV_DIR" || exit 1

echo "Getting NS records from Route 53 zone..."
echo "Working directory: $(pwd)"
echo ""

# Get the NS servers from terraform output
NS_SERVERS=$(terraform output -json public_zone_name_servers 2>/dev/null)

if [ $? -ne 0 ] || [ -z "$NS_SERVERS" ] || [ "$NS_SERVERS" = "null" ]; then
    echo "Error: Could not get NS servers from terraform output"
    echo "Make sure terraform has been applied and Route 53 zone exists"
    echo ""
    echo "Available terraform outputs:"
    terraform output 2>/dev/null | grep -E "(route53|zone|dns)" || echo "No DNS-related outputs found"
    exit 1
fi

# Parse NS servers and build ResourceRecords array
echo "NS servers found:"
echo "$NS_SERVERS" | jq -r '.[]' | while read -r ns; do
    echo "  - $ns"
done

# Build the ResourceRecords array for the change batch
RESOURCE_RECORDS=$(echo "$NS_SERVERS" | jq '[.[] | {"Value": .}]')

if [ -z "$RESOURCE_RECORDS" ] || [ "$RESOURCE_RECORDS" = "null" ]; then
    echo "Error: Failed to parse NS servers"
    exit 1
fi

echo ""
echo "Building change batch..."

# Ensure subdomain ends with a dot for Route 53
if [[ "$SUBDOMAIN" != *. ]]; then
    SUBDOMAIN_WITH_DOT="${SUBDOMAIN}."
else
    SUBDOMAIN_WITH_DOT="$SUBDOMAIN"
fi

# Build the change batch JSON
CHANGE_BATCH=$(cat << EOF
{
    "Changes": [{
        "Action": "UPSERT",
        "ResourceRecordSet": {
            "Name": "$SUBDOMAIN_WITH_DOT",
            "Type": "NS",
            "TTL": $TTL,
            "ResourceRecords": $RESOURCE_RECORDS
        }
    }]
}
EOF
)

echo "Change batch:"
echo "$CHANGE_BATCH" | jq .
echo ""

# Confirm before making changes (unless auto-approve is enabled)
if [ "$AUTO_APPROVE" = "false" ]; then
    read -p "Do you want to proceed with updating the delegation records? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Operation cancelled."
        exit 0
    fi
else
    echo "Auto-approve enabled, proceeding with delegation update..."
fi

echo "Updating delegation records..."

# Execute the AWS CLI command with the delegation profile
AWS_PROFILE="$DELEGATION_PROFILE" aws route53 change-resource-record-sets \
    --hosted-zone-id "$PARENT_ZONE_ID" \
    --change-batch "$CHANGE_BATCH" \
    --no-cli-pager

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Delegation records updated successfully!"
    echo ""
    echo "The subdomain '$SUBDOMAIN' now points to:"
    echo "$NS_SERVERS" | jq -r '.[]' | while read -r ns; do
        echo "  - $ns"
    done
    echo ""
    echo "DNS propagation may take a few minutes to complete."
    echo "You can verify the delegation with:"
    echo "  dig NS $SUBDOMAIN"
else
    echo ""
    echo "❌ Failed to update delegation records"
    echo "Check your AWS credentials and permissions for profile: $DELEGATION_PROFILE"
    exit 1
fi