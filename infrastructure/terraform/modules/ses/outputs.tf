output "domain_identity_arn" {
  description = "ARN of the SES domain identity"
  value       = aws_ses_domain_identity.main.arn
}

output "domain_identity_verification_token" {
  description = "Verification token for the domain identity"
  value       = aws_ses_domain_identity.main.verification_token
}

output "domain_identity_verification_status" {
  description = "Verification status of the domain identity"
  value       = "pending"  # SES verification status is not directly available as an attribute
}

output "dkim_tokens" {
  description = "DKIM tokens for the domain"
  value       = aws_ses_domain_dkim.main.dkim_tokens
}

output "dkim_verification_status" {
  description = "DKIM verification status"
  value       = "pending"  # DKIM verification status is not directly available as an attribute
}

output "mail_from_domain" {
  description = "Mail from domain"
  value       = aws_ses_domain_mail_from.main.mail_from_domain
}

output "mail_from_verification_token" {
  description = "Verification token for mail from domain"
  value       = "pending"  # Verification token is not directly available as an attribute
}

output "mail_from_verification_status" {
  description = "Verification status of mail from domain"
  value       = "pending"  # Verification status is not directly available as an attribute
}

output "domain_name" {
  description = "Domain name"
  value       = aws_ses_domain_identity.main.domain
}

output "mail_from_mx_record" {
  description = "MX record for mail from domain"
  value       = aws_route53_record.mail_from_mx.fqdn
}

output "mail_from_mx_value" {
  description = "MX record value for mail from domain"
  value       = tolist(aws_route53_record.mail_from_mx.records)[0]
}

# Monitoring Outputs
output "configuration_set_name" {
  description = "Name of the SES configuration set"
  value       = var.enable_event_publishing ? aws_ses_configuration_set.main[0].name : null
}

output "configuration_set_arn" {
  description = "ARN of the SES configuration set"
  value       = var.enable_event_publishing ? aws_ses_configuration_set.main[0].arn : null
}

output "sns_topic_arn" {
  description = "ARN of the SNS topic for SES notifications"
  value       = var.enable_event_publishing && var.enable_sns_notifications ? aws_sns_topic.ses_notifications[0].arn : null
}

output "cloudwatch_log_group_name" {
  description = "Name of the CloudWatch log group for SES events"
  value       = var.enable_event_publishing && var.enable_cloudwatch_events ? aws_cloudwatch_log_group.ses_events[0].name : null
}

output "dashboard_url" {
  description = "URL to the CloudWatch dashboard for SES monitoring"
  value       = var.enable_event_publishing && var.create_dashboard ? "https://console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${aws_cloudwatch_dashboard.ses_monitoring[0].dashboard_name}" : null
}

output "monitoring_config" {
  description = "SES monitoring configuration details"
  value = {
    event_publishing_enabled = var.enable_event_publishing
    cloudwatch_enabled      = var.enable_cloudwatch_events
    sns_enabled            = var.enable_sns_notifications
    dashboard_created      = var.create_dashboard
    notification_email     = var.enable_event_publishing ? local.notification_email : null
    event_types           = var.event_types
  }
}