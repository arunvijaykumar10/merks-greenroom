#!/bin/bash

set -euo pipefail

# Check for required dependencies
check_dependencies() {
  local missing_deps=()

  if ! command -v aws &> /dev/null; then
    missing_deps+=("aws")
  fi

  if ! command -v jq &> /dev/null; then
    missing_deps+=("jq")
  fi

  if ! command -v dig &> /dev/null; then
    missing_deps+=("dig")
  fi

  if ! command -v terraform &> /dev/null; then
    missing_deps+=("terraform")
  fi

  if [ ${#missing_deps[@]} -ne 0 ]; then
    echo "Error: Missing required dependencies: ${missing_deps[*]}"
    echo "Please install the missing dependencies and try again."
    exit 1
  fi
}

# Check AWS CLI configuration
check_aws_config() {
  if ! aws sts get-caller-identity &> /dev/null; then
    echo "Error: AWS CLI is not configured or credentials are invalid."
    echo "Please run 'aws configure' or set up your AWS credentials."
    exit 1
  fi
}

# Validate DKIM token by checking if the corresponding Amazon DKIM record exists
validate_dkim_token() {
  local token="$1"

  echo "Validating DKIM token: $token"

  # Check if the Amazon DKIM record exists
  amazon_record=$(dig +short "$token.dkim.amazonses.com" TXT 2>/dev/null || true)

  # Remove quotes and check if record has actual content (not just empty quotes)
  clean_record=$(echo "$amazon_record" | tr -d '"' | tr -d ' ')

  if [ -n "$amazon_record" ] && [ -n "$clean_record" ] && [ "$clean_record" != '""' ]; then
    echo "✓ Token $token is valid (Amazon DKIM record found)"
    echo "  Amazon record: $amazon_record"
    return 0
  else
    echo "✗ Token $token is invalid (Amazon DKIM record not found or empty)"
    if [ -n "$amazon_record" ]; then
      echo "  Found empty record: $amazon_record"
    fi
    return 1
  fi
}

# Check DNS record for DKIM token
check_dns_record() {
  local token="$1"
  local domain="$2"

  echo "Checking DNS record for token: $token"

  # Check CNAME record
  cname_result=$(dig +short "$token._domainkey.$domain" CNAME 2>/dev/null || true)
  if [ -n "$cname_result" ]; then
    echo "✓ CNAME record found: $cname_result"

    # Verify it points to the correct Amazon DKIM record
    if [ "$cname_result" = "$token.dkim.amazonses.com." ]; then
      echo "✓ CNAME record is correctly configured"
    else
      echo "⚠️  CNAME record points to: $cname_result"
      echo "   Expected: $token.dkim.amazonses.com."
    fi
  else
    echo "✗ CNAME record not found or not propagated yet"
  fi
}

if [ $# -ne 1 ]; then
  echo "Usage: $0 <environment>"
  echo "Example: $0 dev"
  echo ""
  echo "This script checks the DKIM status and troubleshoots DKIM token issues."
  exit 1
fi

# Check dependencies and AWS configuration
check_dependencies
check_aws_config

ENV="$1"
TF_DIR="$(dirname "$0")/../environments/$ENV"

if [ ! -d "$TF_DIR" ]; then
  echo "Environment directory not found: $TF_DIR"
  exit 1
fi

cd "$TF_DIR"

echo "Fetching SES domain name from Terraform outputs..."
SES_DOMAIN=$(terraform output -raw ses_domain_name 2>/dev/null || true)
if [ -z "$SES_DOMAIN" ]; then
  echo "Could not get SES domain name from Terraform outputs. Make sure SES is enabled and outputs are available."
  exit 1
fi

AWS_REGION=$(terraform output -raw region 2>/dev/null || echo "us-east-1")

echo "=================================================="
echo "DKIM Status Check for $SES_DOMAIN"
echo "Environment: $ENV"
echo "Region: $AWS_REGION"
echo "=================================================="

# Get SES domain verification status
echo "\n1. SES Domain Verification Status:"
echo "-----------------------------------"
domain_status=$(aws ses get-identity-verification-attributes --region "$AWS_REGION" --identities "$SES_DOMAIN" --output json | jq -r ".VerificationAttributes.\"$SES_DOMAIN\".VerificationStatus" 2>/dev/null || echo "unknown")
echo "Domain verification status: $domain_status"

if [ "$domain_status" != "Success" ]; then
  echo "⚠️  Domain is not verified. DKIM setup requires domain verification first."
  echo "   Please verify your domain in the AWS SES console."
fi

# Get DKIM attributes
echo "\n2. DKIM Configuration:"
echo "----------------------"
DKIM_JSON=$(aws ses get-identity-dkim-attributes --region "$AWS_REGION" --identities "$SES_DOMAIN" --output json 2>/dev/null || echo "{}")
DKIM_ENABLED=$(echo "$DKIM_JSON" | jq -r ".DkimAttributes.\"$SES_DOMAIN\".DkimEnabled" 2>/dev/null || echo "false")
DKIM_STATUS=$(echo "$DKIM_JSON" | jq -r ".DkimAttributes.\"$SES_DOMAIN\".DkimVerificationStatus" 2>/dev/null || echo "unknown")
DKIM_TOKENS=$(echo "$DKIM_JSON" | jq -r ".DkimAttributes.\"$SES_DOMAIN\".DkimTokens[]" 2>/dev/null || true)

echo "DKIM enabled: $DKIM_ENABLED"
echo "DKIM verification status: $DKIM_STATUS"

if [ "$DKIM_ENABLED" != "true" ]; then
  echo "⚠️  DKIM is not enabled. Please enable DKIM in the AWS SES console."
fi

# Check DKIM tokens
echo "\n3. DKIM Tokens:"
echo "---------------"
if [ -n "$DKIM_TOKENS" ]; then
  token_count=$(echo "$DKIM_TOKENS" | wc -l)
  echo "Found $token_count DKIM tokens:"
  echo "$DKIM_TOKENS" | nl

  echo "\n4. DKIM Token Validation:"
  echo "-------------------------"
  valid_count=0
  invalid_count=0

  while IFS= read -r token; do
    if [ -n "$token" ]; then
      if validate_dkim_token "$token"; then
        ((valid_count++))
      else
        ((invalid_count++))
      fi
      echo ""
    fi
  done <<< "$DKIM_TOKENS"

  echo "Summary: $valid_count valid, $invalid_count invalid tokens"

  if [ $invalid_count -gt 0 ]; then
    echo ""
    echo "⚠️  Some DKIM tokens are invalid. This can happen when:"
    echo "   1. Tokens are still being generated by AWS (can take up to 72 hours)"
    echo "   2. There's a temporary AWS service issue"
    echo "   3. The domain verification is incomplete"
    echo ""
    echo "Solutions:"
    echo "   1. Wait and check again later"
    echo "   2. Try disabling and re-enabling DKIM in the AWS SES console"
    echo "   3. Contact AWS support if the issue persists"
  fi

  echo "\n5. DNS Record Check:"
  echo "--------------------"
  while IFS= read -r token; do
    if [ -n "$token" ]; then
      check_dns_record "$token" "$SES_DOMAIN"
      echo ""
    fi
  done <<< "$DKIM_TOKENS"

else
  echo "No DKIM tokens found."
  echo "This might be because:"
  echo "1. DKIM is not enabled for this domain"
  echo "2. The domain is not verified"
  echo "3. There's an issue with the AWS SES configuration"
fi

# Mail-from domain check
echo "\n6. Mail-From Domain:"
echo "--------------------"
mail_from_json=$(aws ses get-identity-mail-from-domain-attributes --region "$AWS_REGION" --identities "$SES_DOMAIN" --output json 2>/dev/null || echo "{}")
mail_from_domain=$(echo "$mail_from_json" | jq -r ".MailFromDomainAttributes.\"$SES_DOMAIN\".MailFromDomain" 2>/dev/null || echo "null")
mail_from_status=$(echo "$mail_from_json" | jq -r ".MailFromDomainAttributes.\"$SES_DOMAIN\".MailFromDomainStatus" 2>/dev/null || echo "unknown")

if [ "$mail_from_domain" != "null" ] && [ "$mail_from_domain" != "" ]; then
  echo "Mail-from domain: $mail_from_domain"
  echo "Mail-from status: $mail_from_status"

  if [ "$mail_from_status" != "Success" ]; then
    echo "⚠️  Mail-from domain is not verified. Check your MX records."
  fi
else
  echo "No custom mail-from domain configured (using default)"
fi

echo "\n=================================================="
echo "DKIM Status Check Complete"
echo "=================================================="

# Provide recommendations
echo "\nRecommendations:"
echo "----------------"

if [ "$domain_status" != "Success" ]; then
  echo "1. ❗ Verify your domain in the AWS SES console first"
fi

if [ "$DKIM_ENABLED" != "true" ]; then
  echo "2. ❗ Enable DKIM for your domain in the AWS SES console"
fi

if [ $invalid_count -gt 0 ]; then
  echo "3. ⏳ Wait for invalid DKIM tokens to become ready (up to 72 hours)"
  echo "4. 🔄 Re-run the setup_dkim.sh script after waiting"
fi

if [ "$DKIM_STATUS" = "Success" ]; then
  echo "✅ DKIM is fully configured and verified!"
elif [ "$DKIM_STATUS" = "Pending" ]; then
  echo "⏳ DKIM verification is pending. Check DNS propagation."
else
  echo "⚠️  DKIM verification needs attention. Check the issues above."
fi

echo "\nUseful commands:"
echo "aws ses get-identity-dkim-attributes --region $AWS_REGION --identities $SES_DOMAIN"
echo "aws ses put-identity-dkim-attributes --region $AWS_REGION --identity $SES_DOMAIN --dkim-enabled"