# SES Domain Identity
resource "aws_ses_domain_identity" "main" {
  domain = var.domain_name
}

# SES Domain DKIM
resource "aws_ses_domain_dkim" "main" {
  domain = aws_ses_domain_identity.main.domain
}

# SES Domain Mail From
resource "aws_ses_domain_mail_from" "main" {
  domain           = aws_ses_domain_identity.main.domain
  mail_from_domain = "mail.${aws_ses_domain_identity.main.domain}"
}

# MX Record for receiving emails (if enabled)
resource "aws_route53_record" "mx" {
  count = var.create_mx_record ? 1 : 0

  zone_id = var.route53_zone_id
  name    = aws_ses_domain_identity.main.domain
  type    = "MX"
  ttl     = var.dns_ttl

  records = [
    "10 inbound-smtp.${data.aws_region.current.name}.amazonaws.com"
  ]
}

# TXT Record for domain verification
resource "aws_route53_record" "verification" {
  zone_id = var.route53_zone_id
  name    = "_amazonses.${aws_ses_domain_identity.main.domain}"
  type    = "TXT"
  ttl     = var.dns_ttl

  records = [aws_ses_domain_identity.main.verification_token]
}

# DKIM CNAME Records
# Note: DKIM tokens are only available after the SES domain is created and verified
# These records need to be created manually after the domain verification is complete
# You can get the DKIM tokens using: aws ses get-identity-dkim-attributes --identities yourdomain.com
# Then create CNAME records for each token: [token]._domainkey.yourdomain.com -> [token].dkim.amazonses.com

# SPF Record for sending domain
resource "aws_route53_record" "spf" {
  count = var.create_spf_record ? 1 : 0

  zone_id = var.route53_zone_id
  name    = aws_ses_domain_identity.main.domain
  type    = "TXT"
  ttl     = var.dns_ttl

  records = ["v=spf1 include:amazonses.com ~all"]
}

# DMARC Record
resource "aws_route53_record" "dmarc" {
  count = var.create_dmarc_record ? 1 : 0

  zone_id = var.route53_zone_id
  name    = "_dmarc.${aws_ses_domain_identity.main.domain}"
  type    = "TXT"
  ttl     = var.dns_ttl

  records = [local.dmarc_policy]
}

# Note: Mail from domain verification happens automatically in SES
# No manual DNS record needed for verification

# MX Record for mail from domain (required for bounce/complaint handling)
resource "aws_route53_record" "mail_from_mx" {
  zone_id = var.route53_zone_id
  name    = aws_ses_domain_mail_from.main.mail_from_domain
  type    = "MX"
  ttl     = var.dns_ttl

  records = [
    "10 feedback-smtp.${data.aws_region.current.name}.amazonses.com"
  ]
}

# SPF Record for mail from domain
resource "aws_route53_record" "mail_from_spf" {
  count = var.create_spf_record ? 1 : 0

  zone_id = var.route53_zone_id
  name    = aws_ses_domain_mail_from.main.mail_from_domain
  type    = "TXT"
  ttl     = var.dns_ttl

  records = ["v=spf1 include:amazonses.com ~all"]
}

# Get current AWS region
data "aws_region" "current" {}

# SES Configuration Set for Event Publishing
resource "aws_ses_configuration_set" "main" {
  count = var.enable_event_publishing ? 1 : 0

  name                       = local.configuration_set_name
  delivery_options {
    tls_policy = "Require"
  }

    reputation_metrics_enabled = true
  sending_enabled            = true
}

# CloudWatch Log Group for SES Events
resource "aws_cloudwatch_log_group" "ses_events" {
  count = var.enable_event_publishing && var.enable_cloudwatch_events ? 1 : 0

  name              = "/aws/ses/${local.configuration_set_name}"
  retention_in_days = var.cloudwatch_log_retention_days

  tags = merge(var.common_tags, {
    Name = "SES Events Log Group"
  })
}

# SNS Topic for SES Event Notifications
resource "aws_sns_topic" "ses_notifications" {
  count = var.enable_event_publishing && var.enable_sns_notifications ? 1 : 0

  name = local.sns_topic_name

  tags = merge(var.common_tags, {
    Name = "SES Event Notifications"
  })
}

# SNS Topic Subscription for Email Notifications
resource "aws_sns_topic_subscription" "email_notifications" {
  count = var.enable_event_publishing && var.enable_sns_notifications ? 1 : 0

  topic_arn = aws_sns_topic.ses_notifications[0].arn
  protocol  = "email"
  endpoint  = local.notification_email
}

# CloudWatch Event Destination for SES
resource "aws_ses_event_destination" "cloudwatch" {
  count = var.enable_event_publishing && var.enable_cloudwatch_events ? 1 : 0

  name                   = "cloudwatch-destination"
  configuration_set_name = aws_ses_configuration_set.main[0].name
  enabled                = true
  matching_types         = var.event_types

  cloudwatch_destination {
    default_value  = "default"
    dimension_name = "MessageTag"
    value_source   = "messageTag"
  }
}

# SNS Event Destination for SES
resource "aws_ses_event_destination" "sns" {
  count = var.enable_event_publishing && var.enable_sns_notifications ? 1 : 0

  name                   = "sns-destination"
  configuration_set_name = aws_ses_configuration_set.main[0].name
  enabled                = true
  matching_types         = ["bounce", "complaint", "delivery", "send", "reject", "open", "click", "renderingFailure"]

  sns_destination {
    topic_arn = aws_sns_topic.ses_notifications[0].arn
  }
}

# CloudWatch Dashboard for SES Monitoring
resource "aws_cloudwatch_dashboard" "ses_monitoring" {
  count = var.enable_event_publishing && var.create_dashboard ? 1 : 0

  dashboard_name = "${var.project_name}-${var.environment}-ses-monitoring"

  dashboard_body = jsonencode({
    widgets = [
      {
        type   = "metric"
        x      = 0
        y      = 0
        width  = 12
        height = 6

        properties = {
          metrics = [
            ["AWS/SES", "Send", "ConfigurationSet", local.configuration_set_name],
            [".", "Delivery", ".", "."],
            [".", "Bounce", ".", "."],
            [".", "Complaint", ".", "."],
            [".", "Reject", ".", "."]
          ]
          view    = "timeSeries"
          stacked = false
          region  = data.aws_region.current.name
          title   = "SES Email Metrics"
          period  = 300
          stat    = "Sum"
        }
      },
      {
        type   = "metric"
        x      = 12
        y      = 0
        width  = 12
        height = 6

        properties = {
          metrics = [
            ["AWS/SES", "Open", "ConfigurationSet", local.configuration_set_name],
            [".", "Click", ".", "."],
            [".", "RenderingFailure", ".", "."]
          ]
          view    = "timeSeries"
          stacked = false
          region  = data.aws_region.current.name
          title   = "SES Engagement Metrics"
          period  = 300
          stat    = "Sum"
        }
      },
      {
        type   = "metric"
        x      = 0
        y      = 6
        width  = 24
        height = 6

        properties = {
          metrics = [
            ["AWS/SES", "Reputation.BounceRate", "ConfigurationSet", local.configuration_set_name],
            [".", "Reputation.ComplaintRate", ".", "."]
          ]
          view    = "timeSeries"
          stacked = false
          region  = data.aws_region.current.name
          title   = "SES Reputation Metrics"
          period  = 300
          stat    = "Average"
          yAxis = {
            left = {
              min = 0
              max = 1
            }
          }
        }
      }
    ]
    })
}

# CloudWatch Alarms for SES Monitoring
resource "aws_cloudwatch_metric_alarm" "high_bounce_rate" {
  count = var.enable_event_publishing && var.enable_cloudwatch_events ? 1 : 0

  alarm_name          = "${var.project_name}-${var.environment}-ses-high-bounce-rate"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "Reputation.BounceRate"
  namespace           = "AWS/SES"
  period              = "300"
  statistic           = "Average"
  threshold           = "0.05"  # 5% bounce rate threshold
  alarm_description   = "This metric monitors SES bounce rate"
  alarm_actions       = var.enable_sns_notifications ? [aws_sns_topic.ses_notifications[0].arn] : []

  dimensions = {
    ConfigurationSet = local.configuration_set_name
  }

  tags = merge(var.common_tags, {
    Name = "SES High Bounce Rate Alarm"
  })
}

resource "aws_cloudwatch_metric_alarm" "high_complaint_rate" {
  count = var.enable_event_publishing && var.enable_cloudwatch_events ? 1 : 0

  alarm_name          = "${var.project_name}-${var.environment}-ses-high-complaint-rate"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "Reputation.ComplaintRate"
  namespace           = "AWS/SES"
  period              = "300"
  statistic           = "Average"
  threshold           = "0.001"  # 0.1% complaint rate threshold
  alarm_description   = "This metric monitors SES complaint rate"
  alarm_actions       = var.enable_sns_notifications ? [aws_sns_topic.ses_notifications[0].arn] : []

  dimensions = {
    ConfigurationSet = local.configuration_set_name
  }

  tags = merge(var.common_tags, {
    Name = "SES High Complaint Rate Alarm"
  })
}

# Local values for dynamic configuration
locals {
  dmarc_policy = var.dmarc_policy != "v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; ruf=mailto:dmarc@yourdomain.com; sp=quarantine; adkim=r; aspf=r;" ? var.dmarc_policy : "v=DMARC1; p=quarantine; rua=mailto:dmarc@${var.domain_name}; ruf=mailto:dmarc@${var.domain_name}; sp=quarantine; adkim=r; aspf=r;"

  # Event publishing configuration
  configuration_set_name = "${var.project_name}-${var.environment}-ses-events"
  sns_topic_name = "${var.project_name}-${var.environment}-ses-notifications"
  notification_email = var.notification_email != "" ? var.notification_email : "admin@${var.domain_name}"
}