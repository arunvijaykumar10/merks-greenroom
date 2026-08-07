#!/bin/bash

# =============================================================================
# Enable HTTPS for Greenroom Load Balancer and Cognito Custom Domain
# =============================================================================
# This script creates a wildcard SSL certificate and configures:
# 1. Load balancer for HTTPS termination with host-based routing
# 2. Cognito custom domain for authentication
#
# Prerequisites:
# - Terraform has been applied and created the load balancer with HTTP listener
# - AWS CLI is configured with appropriate permissions
# - Route53 hosted zone exists for the domain
# - Cognito User Pool exists
#
# Usage: ./enable_https.sh [environment] [region]
# Example: ./enable_https.sh dev us-east-2
# =============================================================================

set -e  # Exit on any error

# Default values
ENVIRONMENT=${1:-"dev"}
AWS_REGION=${2:-"us-east-2"}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TERRAFORM_DIR="$SCRIPT_DIR/../environments/$ENVIRONMENT"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" >&2
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Function to get Terraform output
get_terraform_output() {
    local output_name=$1
    cd "$TERRAFORM_DIR"
    terraform output -raw "$output_name" 2>/dev/null || echo ""
}

# Function to wait for certificate validation
wait_for_certificate() {
    local cert_arn=$1
    local max_attempts=40  # 20 minutes (30 seconds * 40)
    local attempt=1

    log "Waiting for certificate validation (this may take 5-15 minutes)..."

    while [ $attempt -le $max_attempts ]; do
        local status=$(aws acm describe-certificate \
            --certificate-arn "$cert_arn" \
            --region "$AWS_REGION" \
            --query 'Certificate.Status' \
            --output text \
            --no-cli-pager 2>/dev/null || echo "UNKNOWN")

        case $status in
            "ISSUED")
                success "Certificate validated successfully!"
                return 0
                ;;
            "PENDING_VALIDATION")
                echo -n "."
                ;;
            "FAILED"|"VALIDATION_TIMED_OUT")
                error "Certificate validation failed with status: $status"
                return 1
                ;;
            *)
                warning "Unknown certificate status: $status"
                ;;
        esac

        sleep 30
        ((attempt++))
    done

    error "Certificate validation timed out after 20 minutes"
    return 1
}

# Function to create SSL certificate
create_ssl_certificate() {
    local domain=$1
    local hosted_zone_id=$2

    log "Creating SSL certificate for *.$domain"

    # Request certificate
    local cert_arn=$(aws acm request-certificate \
        --domain-name "$domain" \
        --subject-alternative-names "*.$domain" \
        --validation-method DNS \
        --region "$AWS_REGION" \
        --query 'CertificateArn' \
        --output text \
        --no-cli-pager)

    if [ -z "$cert_arn" ] || [ "$cert_arn" = "None" ]; then
        error "Failed to request certificate"
        return 1
    fi

    log "Certificate requested: $cert_arn"

    # Wait a moment for validation options to be available
    sleep 10

    # Get validation records
    log "Retrieving DNS validation records..."
    local validation_records=$(aws acm describe-certificate \
        --certificate-arn "$cert_arn" \
        --region "$AWS_REGION" \
        --query 'Certificate.DomainValidationOptions' \
        --output json \
        --no-cli-pager)

    # Create DNS validation records
    log "Creating DNS validation records in Route53..."
    echo "$validation_records" | jq -r '.[] | @base64' | while read record; do
        local decoded=$(echo "$record" | base64 --decode)
        local name=$(echo "$decoded" | jq -r '.ResourceRecord.Name')
        local value=$(echo "$decoded" | jq -r '.ResourceRecord.Value')
        local type=$(echo "$decoded" | jq -r '.ResourceRecord.Type')

        # Create Route53 record
        aws route53 change-resource-record-sets \
            --hosted-zone-id "$hosted_zone_id" \
            --change-batch "{
                \"Changes\": [{
                    \"Action\": \"UPSERT\",
                    \"ResourceRecordSet\": {
                        \"Name\": \"$name\",
                        \"Type\": \"$type\",
                        \"TTL\": 60,
                        \"ResourceRecords\": [{
                            \"Value\": \"$value\"
                        }]
                    }
                }]
            }" \
            --no-cli-pager >/dev/null
    done

    # Wait for validation
    if wait_for_certificate "$cert_arn"; then
        echo "$cert_arn"
        return 0
    else
        return 1
    fi
}

# Function to add HTTPS listener
add_https_listener() {
    local load_balancer_arn=$1
    local certificate_arn=$2
    local frontend_tg_arn=$3

    log "Adding HTTPS listener to load balancer..."

    local https_listener_arn=$(aws elbv2 create-listener \
        --load-balancer-arn "$load_balancer_arn" \
        --protocol HTTPS \
        --port 443 \
        --ssl-policy "ELBSecurityPolicy-TLS-1-2-2017-01" \
        --certificates "CertificateArn=$certificate_arn" \
        --default-actions "Type=forward,TargetGroupArn=$frontend_tg_arn" \
        --query 'Listeners[0].ListenerArn' \
        --output text \
        --no-cli-pager)

    if [ -z "$https_listener_arn" ] || [ "$https_listener_arn" = "None" ]; then
        error "Failed to create HTTPS listener"
        return 1
    fi

    success "HTTPS listener created: $https_listener_arn"
    echo "$https_listener_arn"
}

# Function to add listener rules for host-based routing
add_https_routing_rules() {
    local https_listener_arn=$1
    local api_subdomain=$2
    local frontend_subdomain=$3
    local api_tg_arn=$4
    local frontend_tg_arn=$5

        log "Adding host-based routing rules to HTTPS listener..."
    log "Using HTTPS listener ARN: $https_listener_arn"

    # API routing rule
    log "Creating API routing rule..."
    if aws elbv2 create-rule \
        --listener-arn "$https_listener_arn" \
        --priority 100 \
        --conditions "Field=host-header,Values=$api_subdomain" \
        --actions "Type=forward,TargetGroupArn=$api_tg_arn" \
        --no-cli-pager; then
        success "API routing rule created: $api_subdomain -> API target group"
    else
        error "Failed to create API routing rule"
        exit 1
    fi

    # Frontend routing rule
    log "Creating frontend routing rule..."
    if aws elbv2 create-rule \
        --listener-arn "$https_listener_arn" \
        --priority 101 \
        --conditions "Field=host-header,Values=$frontend_subdomain" \
        --actions "Type=forward,TargetGroupArn=$frontend_tg_arn" \
        --no-cli-pager; then
        success "Frontend routing rule created: $frontend_subdomain -> Frontend target group"
    else
        error "Failed to create frontend routing rule"
        exit 1
    fi
}

# Function to update HTTP listener to redirect to HTTPS
update_http_redirect() {
    local http_listener_arn=$1

    log "Updating HTTP listener to permanently redirect all traffic from port 80 to port 443..."

    # Remove any existing rules for the HTTP listener to ensure clean redirect
    log "Removing any existing rules from HTTP listener..."
    local existing_rules=$(aws elbv2 describe-rules \
        --listener-arn "$http_listener_arn" \
        --query 'Rules[?!IsDefault].RuleArn' \
        --output text \
        --no-cli-pager 2>/dev/null || echo "")

    if [ -n "$existing_rules" ] && [ "$existing_rules" != "None" ]; then
        for rule_arn in $existing_rules; do
            if [ -n "$rule_arn" ] && [ "$rule_arn" != "None" ]; then
                log "Deleting HTTP listener rule: $rule_arn"
                aws elbv2 delete-rule --rule-arn "$rule_arn" --no-cli-pager >/dev/null 2>&1 || true
            fi
        done
    fi

    # Update HTTP listener with permanent redirect (no target groups)
    aws elbv2 modify-listener \
        --listener-arn "$http_listener_arn" \
        --default-actions "Type=redirect,RedirectConfig={Protocol=HTTPS,Port=443,StatusCode=HTTP_301}" \
        --no-cli-pager >/dev/null

    success "HTTP listener configured for permanent redirect: port 80 -> port 443 (HTTP 301)"
}

# Function to get or create SSL certificate for Cognito (must be in us-east-1)
get_or_create_cognito_certificate() {
    local domain=$1
    local hosted_zone_id=$2
    local cognito_region="us-east-1"  # CloudFront requires certificates in us-east-1

    log "Checking for SSL certificate in $cognito_region for Cognito..." >&2

    # Check if certificate already exists in us-east-1
    local existing_cert=$(aws acm list-certificates \
        --region "$cognito_region" \
        --query "CertificateSummaryList[?DomainName=='*.$domain'].CertificateArn | [0]" \
        --output text \
        --no-cli-pager 2>/dev/null || echo "None")

    # If not found, try by base domain name
    if [ "$existing_cert" = "None" ] || [ -z "$existing_cert" ]; then
        existing_cert=$(aws acm list-certificates \
            --region "$cognito_region" \
            --query "CertificateSummaryList[?DomainName=='$domain'].CertificateArn | [0]" \
            --output text \
            --no-cli-pager 2>/dev/null || echo "None")
    fi

    # If still not found, check all certificates for our domain in subject alternative names
    if [ "$existing_cert" = "None" ] || [ -z "$existing_cert" ]; then
        log "Searching all certificates in $cognito_region for matching domain..." >&2
        local all_certs=$(aws acm list-certificates --region "$cognito_region" --query "CertificateSummaryList[].CertificateArn" --output text --no-cli-pager 2>/dev/null || echo "")
        for cert_arn in $all_certs; do
            if [ -n "$cert_arn" ] && [ "$cert_arn" != "None" ]; then
                local cert_domains=$(aws acm describe-certificate \
                    --certificate-arn "$cert_arn" \
                    --region "$cognito_region" \
                    --query "Certificate.SubjectAlternativeNames[]" \
                    --output text \
                    --no-cli-pager 2>/dev/null || echo "")
                if echo "$cert_domains" | grep -q "*.$domain"; then
                    existing_cert="$cert_arn"
                    break
                fi
            fi
        done
    fi

    if [ "$existing_cert" != "None" ] && [ -n "$existing_cert" ]; then
        log "Found existing certificate in $cognito_region: $existing_cert" >&2
        echo "$existing_cert"
        return 0
    fi

    # Need to create new certificate in us-east-1
    log "No certificate found in $cognito_region, creating new one..." >&2
    local cognito_cert_arn=$(create_ssl_certificate_in_region "$domain" "$hosted_zone_id" "$cognito_region")

    if [ $? -eq 0 ] && [ -n "$cognito_cert_arn" ]; then
        echo "$cognito_cert_arn"
        return 0
    else
        error "Failed to create certificate in $cognito_region for Cognito"
        return 1
    fi
}

# Function to create SSL certificate in a specific region
create_ssl_certificate_in_region() {
    local domain=$1
    local hosted_zone_id=$2
    local region=$3

    log "Creating SSL certificate for *.$domain in region $region" >&2

    # Request certificate
    local cert_arn=$(aws acm request-certificate \
        --domain-name "$domain" \
        --subject-alternative-names "*.$domain" \
        --validation-method DNS \
        --region "$region" \
        --query 'CertificateArn' \
        --output text \
        --no-cli-pager)

    if [ -z "$cert_arn" ] || [ "$cert_arn" = "None" ]; then
        error "Failed to request certificate in $region"
        return 1
    fi

    log "Certificate requested in $region: $cert_arn" >&2

    # Wait a moment for validation options to be available
    sleep 10

    # Get validation records
    log "Retrieving DNS validation records for $region certificate..." >&2
    local validation_records=$(aws acm describe-certificate \
        --certificate-arn "$cert_arn" \
        --region "$region" \
        --query 'Certificate.DomainValidationOptions' \
        --output json \
        --no-cli-pager)

    # Create DNS validation records
    log "Creating DNS validation records in Route53 for $region certificate..." >&2
    echo "$validation_records" | jq -r '.[] | @base64' | while read record; do
        local decoded=$(echo "$record" | base64 --decode)
        local name=$(echo "$decoded" | jq -r '.ResourceRecord.Name')
        local value=$(echo "$decoded" | jq -r '.ResourceRecord.Value')
        local type=$(echo "$decoded" | jq -r '.ResourceRecord.Type')

        # Create Route53 record
        aws route53 change-resource-record-sets \
            --hosted-zone-id "$hosted_zone_id" \
            --change-batch "{
                \"Changes\": [{
                    \"Action\": \"UPSERT\",
                    \"ResourceRecordSet\": {
                        \"Name\": \"$name\",
                        \"Type\": \"$type\",
                        \"TTL\": 60,
                        \"ResourceRecords\": [{
                            \"Value\": \"$value\"
                        }]
                    }
                }]
            }" \
            --no-cli-pager >/dev/null
    done

    # Wait for validation
    if wait_for_certificate_in_region "$cert_arn" "$region"; then
        echo "$cert_arn"
        return 0
    else
        return 1
    fi
}

# Function to wait for certificate validation in specific region
wait_for_certificate_in_region() {
    local cert_arn=$1
    local region=$2
    local max_attempts=40  # 20 minutes (30 seconds * 40)
    local attempt=1

    log "Waiting for certificate validation in $region (this may take 5-15 minutes)..." >&2

    while [ $attempt -le $max_attempts ]; do
        local status=$(aws acm describe-certificate \
            --certificate-arn "$cert_arn" \
            --region "$region" \
            --query 'Certificate.Status' \
            --output text \
            --no-cli-pager 2>/dev/null || echo "UNKNOWN")

        case $status in
            "ISSUED")
                success "Certificate validated successfully in $region!"
                return 0
                ;;
            "PENDING_VALIDATION")
                echo -n "."
                ;;
            "FAILED"|"VALIDATION_TIMED_OUT")
                error "Certificate validation failed in $region with status: $status"
                return 1
                ;;
            *)
                warning "Unknown certificate status in $region: $status"
                ;;
        esac

        sleep 30
        ((attempt++))
    done

    error "Certificate validation timed out in $region after 20 minutes"
    return 1
}

# Function to create Cognito custom domain
create_cognito_custom_domain() {
    local certificate_arn=$1
    local auth_subdomain=$2
    local hosted_zone_id=$3
    local user_pool_id=$4

    log "Setting up Cognito custom domain: $auth_subdomain"

    # Check if custom domain already exists
    local existing_domain=$(aws cognito-idp describe-user-pool-domain \
        --domain "$auth_subdomain" \
        --query 'DomainDescription.Domain' \
        --output text \
        --no-cli-pager 2>/dev/null || echo "None")

    if [ "$existing_domain" != "None" ] && [ -n "$existing_domain" ]; then
        log "Cognito custom domain already exists: $existing_domain"
        local cloudfront_domain=$(aws cognito-idp describe-user-pool-domain \
            --domain "$auth_subdomain" \
            --query 'DomainDescription.CloudFrontDistribution' \
            --output text \
            --no-cli-pager 2>/dev/null || echo "")
    else
        log "Creating Cognito custom domain..."

                        # Verify certificate exists and is valid before proceeding
        log "Verifying certificate exists and is issued..."
        local cert_status=$(aws acm describe-certificate \
            --certificate-arn "$certificate_arn" \
            --region "us-east-1" \
            --query 'Certificate.Status' \
            --output text \
            --no-cli-pager 2>/dev/null || echo "NOT_FOUND")

        log "Certificate status: $cert_status"

        if [ "$cert_status" != "ISSUED" ]; then
            error "Certificate is not in ISSUED status (current: $cert_status)"
            error "Cannot create Cognito custom domain with invalid certificate"
            return 1
        fi

        # Create the custom domain
        log "Attempting to create custom domain with certificate: $certificate_arn"
        log "Domain: $auth_subdomain"
        log "User Pool ID: $user_pool_id"

        # Capture stdout and stderr separately for better error handling
        local create_output_file=$(mktemp)
        local create_error_file=$(mktemp)

                        log "Temp files created: $create_output_file, $create_error_file"
        log "Executing AWS command..."

        set +e  # Temporarily disable exit on error

        # Execute AWS command (AWS CLI has built-in timeouts)
        aws cognito-idp create-user-pool-domain \
            --domain "$auth_subdomain" \
            --user-pool-id "$user_pool_id" \
            --custom-domain-config "{\"CertificateArn\":\"$certificate_arn\"}" \
            --query 'CloudFrontDomain' \
            --output text \
            --no-cli-pager >"$create_output_file" 2>"$create_error_file"

        local create_exit_code=$?
        set -e  # Re-enable exit on error

        log "AWS command completed with exit code: $create_exit_code"

        local create_result=""
        local create_error=""

        if [ -f "$create_output_file" ]; then
            create_result=$(cat "$create_output_file" 2>/dev/null || echo "")
            log "Output file size: $(wc -c < "$create_output_file" 2>/dev/null || echo "0") bytes"
        else
            log "Output file does not exist"
        fi

        if [ -f "$create_error_file" ]; then
            create_error=$(cat "$create_error_file" 2>/dev/null || echo "")
            log "Error file size: $(wc -c < "$create_error_file" 2>/dev/null || echo "0") bytes"
        else
            log "Error file does not exist"
        fi

        # Clean up temp files
        rm -f "$create_output_file" "$create_error_file"

        log "Create domain result: '$create_result'"
        log "Create domain error: '$create_error'"
        log "Exit code: $create_exit_code"

        # More detailed analysis of the result
        log "Analyzing results..."
        log "Exit code check: create_exit_code=$create_exit_code"
        log "Result empty check: create_result='$create_result' (length: ${#create_result})"
        log "Result None check: $([ "$create_result" = "None" ] && echo "true" || echo "false")"

        if [ $create_exit_code -ne 0 ] || [ -z "$create_result" ] || [ "$create_result" = "None" ]; then
            log "Command failed or returned empty/None result"

            if echo "$create_error" | grep -q "domain already exists"; then
                warning "Custom domain already exists, continuing..."
                # Get the existing domain info
                local cloudfront_domain=$(aws cognito-idp describe-user-pool-domain \
                    --domain "$auth_subdomain" \
                    --query 'DomainDescription.CloudFrontDistribution' \
                    --output text \
                    --no-cli-pager 2>/dev/null || echo "")
                log "Retrieved existing CloudFront domain: $cloudfront_domain"
            elif echo "$create_error" | grep -q "Was not able to resolve a DNS A record"; then
                error "DNS propagation not complete. The parent domain ($ssl_domain) A record is not yet resolvable."
                error "Please wait a few more minutes and try again, or check your DNS configuration."
                return 1
            elif echo "$create_error" | grep -q "InvalidParameterException"; then
                error "Invalid parameter in request:"
                error "$create_error"
                return 1
                         elif [ -z "$create_error" ] && [ $create_exit_code -ne 0 ]; then
                 error "Command failed with exit code $create_exit_code but no error message captured"
                 log "This might indicate unexpected AWS CLI behavior or missing dependencies"
                 return 1
            else
                error "Failed to create Cognito custom domain:"
                error "Exit code: $create_exit_code"
                error "Error output: $create_error"
                return 1
            fi
        else
            log "Command succeeded"
            local cloudfront_domain="$create_result"
            success "Cognito custom domain created: $auth_subdomain"
            log "CloudFront domain: $cloudfront_domain"
        fi
    fi

    if [ -z "$cloudfront_domain" ] || [ "$cloudfront_domain" = "None" ]; then
        # Get CloudFront domain from existing domain
        cloudfront_domain=$(aws cognito-idp describe-user-pool-domain \
            --domain "$auth_subdomain" \
            --query 'DomainDescription.CloudFrontDistribution' \
            --output text \
            --no-cli-pager 2>/dev/null || echo "")
    fi

    if [ -z "$cloudfront_domain" ] || [ "$cloudfront_domain" = "None" ]; then
        error "Could not retrieve CloudFront distribution domain"
        return 1
    fi

    log "CloudFront distribution: $cloudfront_domain"

    # Create/update CNAME record in Route53
    log "Creating CNAME record for auth subdomain..."
    aws route53 change-resource-record-sets \
        --hosted-zone-id "$hosted_zone_id" \
        --change-batch "{
            \"Changes\": [{
                \"Action\": \"UPSERT\",
                \"ResourceRecordSet\": {
                    \"Name\": \"$auth_subdomain\",
                    \"Type\": \"CNAME\",
                    \"TTL\": 300,
                    \"ResourceRecords\": [{
                        \"Value\": \"$cloudfront_domain\"
                    }]
                }
            }]
        }" \
        --no-cli-pager >/dev/null

    success "CNAME record created: $auth_subdomain -> $cloudfront_domain"

    # Wait for domain to become active
    log "Waiting for Cognito custom domain to become active..."
    local max_attempts=20  # 10 minutes (30 seconds * 20)
    local attempt=1

    while [ $attempt -le $max_attempts ]; do
        local status=$(aws cognito-idp describe-user-pool-domain \
            --domain "$auth_subdomain" \
            --query 'DomainDescription.Status' \
            --output text \
            --no-cli-pager 2>/dev/null || echo "UNKNOWN")

        case $status in
            "ACTIVE")
                success "Cognito custom domain is now active!"
                return 0
                ;;
            "CREATING"|"UPDATING")
                echo -n "."
                ;;
            "FAILED")
                error "Cognito custom domain failed to activate"
                return 1
                ;;
            *)
                warning "Unknown domain status: $status"
                ;;
        esac

        sleep 30
        ((attempt++))
    done

    warning "Cognito custom domain activation timed out after 10 minutes"
    log "Domain may still be activating. Check status with: aws cognito-idp describe-user-pool-domain --domain $auth_subdomain"
    return 0
}

# Main execution
main() {
    log "Starting HTTPS enablement for $ENVIRONMENT environment in $AWS_REGION"

    # Verify Terraform directory exists
    if [ ! -d "$TERRAFORM_DIR" ]; then
        error "Terraform directory not found: $TERRAFORM_DIR"
        exit 1
    fi

    # Get Terraform outputs
    log "Retrieving Terraform outputs..."
    local load_balancer_arn=$(get_terraform_output "load_balancer_arn")
    local hosted_zone_id=$(get_terraform_output "public_zone_id")
    local ssl_domain=$(get_terraform_output "ssl_domain")
    local api_subdomain=$(get_terraform_output "api_subdomain")
    local frontend_subdomain=$(get_terraform_output "frontend_subdomain")
    local frontend_tg_arn=$(get_terraform_output "frontend_target_group_arn")
    local api_tg_arn=$(get_terraform_output "api_target_group_arn")
    local http_listener_arn=$(get_terraform_output "http_listener_arn")
    local cognito_user_pool_id=$(get_terraform_output "cognito_user_pool_id")
    local load_balancer_zone_id=$(get_terraform_output "load_balancer_zone_id")

    # Validate required outputs
    local missing_outputs=()
    [ -z "$load_balancer_arn" ] && missing_outputs+=("load_balancer_arn")
    [ -z "$hosted_zone_id" ] && missing_outputs+=("public_zone_id")
    [ -z "$ssl_domain" ] && missing_outputs+=("ssl_domain")
    [ -z "$api_subdomain" ] && missing_outputs+=("api_subdomain")
    [ -z "$frontend_subdomain" ] && missing_outputs+=("frontend_subdomain")
    [ -z "$frontend_tg_arn" ] && missing_outputs+=("frontend_target_group_arn")
    [ -z "$api_tg_arn" ] && missing_outputs+=("api_target_group_arn")
    [ -z "$http_listener_arn" ] && missing_outputs+=("http_listener_arn")
    [ -z "$cognito_user_pool_id" ] && missing_outputs+=("cognito_user_pool_id")
    [ -z "$load_balancer_zone_id" ] && missing_outputs+=("load_balancer_zone_id")

    if [ ${#missing_outputs[@]} -gt 0 ]; then
        error "Missing required Terraform outputs: ${missing_outputs[*]}"
        error "Please ensure Terraform has been applied successfully in the $ENVIRONMENT environment"
        exit 1
    fi

    # Calculate auth subdomain
    local auth_subdomain="auth.$ssl_domain"

    log "Configuration:"
    log "  Load Balancer: $load_balancer_arn"
    log "  Domain: $ssl_domain"
    log "  API Subdomain: $api_subdomain"
    log "  Frontend Subdomain: $frontend_subdomain"
    log "  Auth Subdomain: $auth_subdomain"
    log "  Cognito User Pool: $cognito_user_pool_id"
    log "  Hosted Zone: $hosted_zone_id"

    # Check if certificate already exists
    log "Checking for existing certificate..."

    # First try to find by wildcard domain name
    local existing_cert=$(aws acm list-certificates \
        --region "$AWS_REGION" \
        --query "CertificateSummaryList[?DomainName=='*.$ssl_domain'].CertificateArn | [0]" \
        --output text \
        --no-cli-pager 2>/dev/null || echo "None")

    # If not found, try to find by base domain name (certificate might have base domain as primary)
    if [ "$existing_cert" = "None" ] || [ -z "$existing_cert" ]; then
        existing_cert=$(aws acm list-certificates \
            --region "$AWS_REGION" \
            --query "CertificateSummaryList[?DomainName=='$ssl_domain'].CertificateArn | [0]" \
            --output text \
            --no-cli-pager 2>/dev/null || echo "None")
    fi

    # If still not found, check all certificates for our domain in subject alternative names
    if [ "$existing_cert" = "None" ] || [ -z "$existing_cert" ]; then
        log "Searching all certificates for matching domain..."
        local all_certs=$(aws acm list-certificates --region "$AWS_REGION" --query "CertificateSummaryList[].CertificateArn" --output text --no-cli-pager 2>/dev/null || echo "")
        for cert_arn in $all_certs; do
            if [ -n "$cert_arn" ] && [ "$cert_arn" != "None" ]; then
                local cert_domains=$(aws acm describe-certificate \
                    --certificate-arn "$cert_arn" \
                    --region "$AWS_REGION" \
                    --query "Certificate.SubjectAlternativeNames[]" \
                    --output text \
                    --no-cli-pager 2>/dev/null || echo "")
                if echo "$cert_domains" | grep -q "*.$ssl_domain"; then
                    existing_cert="$cert_arn"
                    break
                fi
            fi
        done
    fi

    local certificate_arn
    if [ "$existing_cert" != "None" ] && [ -n "$existing_cert" ]; then
        log "Found existing certificate: $existing_cert"
        certificate_arn="$existing_cert"
    else
        log "No existing certificate found, creating new one..."
        certificate_arn=$(create_ssl_certificate "$ssl_domain" "$hosted_zone_id")
        if [ $? -ne 0 ]; then
            error "Failed to create SSL certificate"
            exit 1
        fi
    fi

    # Check if HTTPS listener already exists
    log "Checking for existing HTTPS listener..."
    local existing_https_listener=$(aws elbv2 describe-listeners \
        --load-balancer-arn "$load_balancer_arn" \
        --query 'Listeners[?Port==`443`].ListenerArn | [0]' \
        --output text \
        --no-cli-pager 2>/dev/null || echo "None")

    log "HTTPS listener check result: '$existing_https_listener'"

    local https_listener_arn
    if [ "$existing_https_listener" != "None" ] && [ -n "$existing_https_listener" ]; then
        log "HTTPS listener already exists: $existing_https_listener"
        https_listener_arn="$existing_https_listener"
    else
        log "Creating new HTTPS listener..."
        https_listener_arn=$(add_https_listener "$load_balancer_arn" "$certificate_arn" "$frontend_tg_arn")
        if [ $? -ne 0 ]; then
            error "Failed to create HTTPS listener"
            exit 1
        fi
        log "HTTPS listener created successfully: $https_listener_arn"
    fi

    # Add routing rules
    add_https_routing_rules "$https_listener_arn" "$api_subdomain" "$frontend_subdomain" "$api_tg_arn" "$frontend_tg_arn"

    # Update HTTP listener to redirect
    update_http_redirect "$http_listener_arn"

    success "Load balancer HTTPS configuration completed successfully!"

    # Set up Cognito custom domain
    log ""
    log "=== Setting up Cognito Custom Domain ==="

        # First, ensure parent domain has an A record (required by Cognito)
    log "Ensuring parent domain has A record for Cognito validation..."
    local load_balancer_dns=$(get_terraform_output "load_balancer_dns_name")

    aws route53 change-resource-record-sets \
        --hosted-zone-id "$hosted_zone_id" \
        --change-batch "{
            \"Changes\": [{
                \"Action\": \"UPSERT\",
                \"ResourceRecordSet\": {
                    \"Name\": \"$ssl_domain\",
                    \"Type\": \"A\",
                    \"AliasTarget\": {
                        \"DNSName\": \"$load_balancer_dns\",
                        \"EvaluateTargetHealth\": false,
                        \"HostedZoneId\": \"$load_balancer_zone_id\"
                    }
                }
            }]
        }" \
        --no-cli-pager >/dev/null

    success "Parent domain A record alias created: $ssl_domain -> $load_balancer_dns"

    # Wait for DNS propagation (Cognito requires the parent domain to resolve)
    log "Waiting for DNS propagation (60 seconds - required for Cognito domain validation)..."
    sleep 60

    # Verify parent domain resolves before proceeding
    log "Verifying parent domain ($ssl_domain) resolves..."
    local max_dns_attempts=5
    local dns_attempt=1
    local dns_resolved=false

    while [ $dns_attempt -le $max_dns_attempts ]; do
        if nslookup "$ssl_domain" >/dev/null 2>&1 || dig "$ssl_domain" >/dev/null 2>&1 || host "$ssl_domain" >/dev/null 2>&1; then
            success "Parent domain resolves successfully"
            dns_resolved=true
            break
        else
            warning "Attempt $dns_attempt/$max_dns_attempts: Parent domain not yet resolvable, waiting 30 seconds..."
            sleep 30
            ((dns_attempt++))
        fi
    done

    if [ "$dns_resolved" = false ]; then
        error "Parent domain ($ssl_domain) is not resolvable after DNS propagation wait"
        error "This is required for Cognito custom domain creation"
        error "Please check your DNS configuration and try again later"
        return 1
    fi

    # Get/create certificate for Cognito (must be in us-east-1 for CloudFront)
    log "Ensuring SSL certificate exists in us-east-1 for Cognito CloudFront..."
    local cognito_cert_arn=$(get_or_create_cognito_certificate "$ssl_domain" "$hosted_zone_id")

    create_cognito_custom_domain "$cognito_cert_arn" "$auth_subdomain" "$hosted_zone_id" "$cognito_user_pool_id"

    success "All HTTPS configuration completed successfully!"
    log ""
    log "Your services are now available at:"
    log "  Frontend: https://$frontend_subdomain"
    log "  API: https://$api_subdomain"
    log "  Auth: https://$auth_subdomain"
    log ""
    log "HTTP requests will automatically redirect to HTTPS"
}

# Check if running directly (not sourced)
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    main "$@"
fi