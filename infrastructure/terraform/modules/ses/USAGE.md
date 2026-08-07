# SES Usage Guide

This guide shows how to use Amazon SES in your applications after the infrastructure is deployed.

## Environment Variables

The following environment variables are automatically configured in your ECS tasks:

- `SES_REGION` - AWS region for SES (e.g., "us-east-1")
- `SES_DOMAIN` - Your verified domain (e.g., "greenroom-dev.tabletoplabs.studio")
- `SES_MAIL_FROM_DOMAIN` - Mail from domain (e.g., "mail.greenroom-dev.tabletoplabs.studio")

## Node.js/JavaScript Example

```javascript
const AWS = require('aws-sdk');

// Configure AWS SDK
const ses = new AWS.SES({
  region: process.env.SES_REGION || 'us-east-1'
});

// Send a simple email
async function sendEmail(to, subject, body) {
  const params = {
    Source: `noreply@${process.env.SES_DOMAIN}`,
    Destination: {
      ToAddresses: [to]
    },
    Message: {
      Subject: {
        Data: subject,
        Charset: 'UTF-8'
      },
      Body: {
        Text: {
          Data: body,
          Charset: 'UTF-8'
        }
      }
    }
  };

  try {
    const result = await ses.sendEmail(params).promise();
    console.log('Email sent successfully:', result.MessageId);
    return result;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
}

// Send HTML email
async function sendHTMLEmail(to, subject, htmlBody, textBody) {
  const params = {
    Source: `noreply@${process.env.SES_DOMAIN}`,
    Destination: {
      ToAddresses: [to]
    },
    Message: {
      Subject: {
        Data: subject,
        Charset: 'UTF-8'
      },
      Body: {
        Html: {
          Data: htmlBody,
          Charset: 'UTF-8'
        },
        Text: {
          Data: textBody,
          Charset: 'UTF-8'
        }
      }
    }
  };

  try {
    const result = await ses.sendEmail(params).promise();
    console.log('HTML email sent successfully:', result.MessageId);
    return result;
  } catch (error) {
    console.error('Error sending HTML email:', error);
    throw error;
  }
}

// Send email with attachments
async function sendEmailWithAttachment(to, subject, body, attachmentPath, attachmentName) {
  const fs = require('fs');
  const mime = require('mime-types');

  const fileContent = fs.readFileSync(attachmentPath);
  const contentType = mime.lookup(attachmentPath) || 'application/octet-stream';

  const params = {
    RawMessage: {
      Data: `From: noreply@${process.env.SES_DOMAIN}
To: ${to}
Subject: ${subject}
MIME-Version: 1.0
Content-Type: multipart/mixed; boundary="boundary"

--boundary
Content-Type: text/plain; charset=UTF-8

${body}

--boundary
Content-Type: ${contentType}; name="${attachmentName}"
Content-Transfer-Encoding: base64
Content-Disposition: attachment; filename="${attachmentName}"

${fileContent.toString('base64')}

--boundary--`
    }
  };

  try {
    const result = await ses.sendRawEmail(params).promise();
    console.log('Email with attachment sent successfully:', result.MessageId);
    return result;
  } catch (error) {
    console.error('Error sending email with attachment:', error);
    throw error;
  }
}

// Usage examples
async function examples() {
  // Send welcome email
  await sendEmail(
    'user@example.com',
    'Welcome to Greenroom!',
    'Thank you for joining Greenroom. We\'re excited to have you on board!'
  );

  // Send HTML welcome email
  await sendHTMLEmail(
    'user@example.com',
    'Welcome to Greenroom!',
    '<h1>Welcome to Greenroom!</h1><p>Thank you for joining us. We\'re excited to have you on board!</p>',
    'Welcome to Greenroom! Thank you for joining us. We\'re excited to have you on board!'
  );
}

module.exports = {
  sendEmail,
  sendHTMLEmail,
  sendEmailWithAttachment
};
```

## Python Example

```python
import boto3
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication

# Configure AWS SES client
ses = boto3.client('ses', region_name=os.environ.get('SES_REGION', 'us-east-1'))

def send_email(to_email, subject, body, html_body=None):
    """
    Send an email using SES
    """
    source = f"noreply@{os.environ.get('SES_DOMAIN')}"

    if html_body:
        # Send HTML email
        response = ses.send_email(
            Source=source,
            Destination={'ToAddresses': [to_email]},
            Message={
                'Subject': {'Data': subject, 'Charset': 'UTF-8'},
                'Body': {
                    'Html': {'Data': html_body, 'Charset': 'UTF-8'},
                    'Text': {'Data': body, 'Charset': 'UTF-8'}
                }
            }
        )
    else:
        # Send plain text email
        response = ses.send_email(
            Source=source,
            Destination={'ToAddresses': [to_email]},
            Message={
                'Subject': {'Data': subject, 'Charset': 'UTF-8'},
                'Body': {'Text': {'Data': body, 'Charset': 'UTF-8'}}
            }
        )

    print(f"Email sent successfully: {response['MessageId']}")
    return response

def send_email_with_attachment(to_email, subject, body, attachment_path, attachment_name):
    """
    Send an email with attachment using SES
    """
    source = f"noreply@{os.environ.get('SES_DOMAIN')}"

    # Create message
    msg = MIMEMultipart()
    msg['Subject'] = subject
    msg['From'] = source
    msg['To'] = to_email

    # Add text body
    text_part = MIMEText(body, 'plain', 'utf-8')
    msg.attach(text_part)

    # Add attachment
    with open(attachment_path, 'rb') as f:
        attachment = MIMEApplication(f.read())
        attachment.add_header('Content-Disposition', 'attachment', filename=attachment_name)
        msg.attach(attachment)

    # Send raw email
    response = ses.send_raw_email(
        Source=source,
        Destinations=[to_email],
        RawMessage={'Data': msg.as_string()}
    )

    print(f"Email with attachment sent successfully: {response['MessageId']}")
    return response

# Usage examples
if __name__ == "__main__":
    # Send welcome email
    send_email(
        'user@example.com',
        'Welcome to Greenroom!',
        'Thank you for joining Greenroom. We\'re excited to have you on board!'
    )

    # Send HTML welcome email
    send_email(
        'user@example.com',
        'Welcome to Greenroom!',
        'Thank you for joining Greenroom. We\'re excited to have you on board!',
        '<h1>Welcome to Greenroom!</h1><p>Thank you for joining us. We\'re excited to have you on board!</p>'
    )
```

## Ruby Example

```ruby
require 'aws-sdk-ses'
require 'mail'

# Configure AWS SES client
ses = Aws::SES::Client.new(region: ENV['SES_REGION'] || 'us-east-1')

def send_email(to_email, subject, body, html_body = nil)
  source = "noreply@#{ENV['SES_DOMAIN']}"

  if html_body
    # Send HTML email
    response = ses.send_email({
      source: source,
      destination: {
        to_addresses: [to_email]
      },
      message: {
        subject: {
          data: subject,
          charset: 'UTF-8'
        },
        body: {
          html: {
            data: html_body,
            charset: 'UTF-8'
          },
          text: {
            data: body,
            charset: 'UTF-8'
          }
        }
      }
    })
  else
    # Send plain text email
    response = ses.send_email({
      source: source,
      destination: {
        to_addresses: [to_email]
      },
      message: {
        subject: {
          data: subject,
          charset: 'UTF-8'
        },
        body: {
          text: {
            data: body,
            charset: 'UTF-8'
          }
        }
      }
    })
  end

  puts "Email sent successfully: #{response.message_id}"
  response
end

def send_email_with_attachment(to_email, subject, body, attachment_path, attachment_name)
  source = "noreply@#{ENV['SES_DOMAIN']}"

  # Create mail object
  mail = Mail.new do
    from    source
    to      to_email
    subject subject
    body    body

    add_file attachment_path
  end

  # Send raw email
  response = ses.send_raw_email({
    source: source,
    destinations: [to_email],
    raw_message: {
      data: mail.to_s
    }
  })

  puts "Email with attachment sent successfully: #{response.message_id}"
  response
end

# Usage examples
send_email(
  'user@example.com',
  'Welcome to Greenroom!',
  'Thank you for joining Greenroom. We\'re excited to have you on board!'
)

send_email(
  'user@example.com',
  'Welcome to Greenroom!',
  'Thank you for joining Greenroom. We\'re excited to have you on board!',
  '<h1>Welcome to Greenroom!</h1><p>Thank you for joining us. We\'re excited to have you on board!</p>'
)
```

## Go Example

```go
package main

import (
    "fmt"
    "os"

    "github.com/aws/aws-sdk-go/aws"
    "github.com/aws/aws-sdk-go/aws/session"
    "github.com/aws/aws-sdk-go/service/ses"
)

func sendEmail(to, subject, body string) error {
    // Create SES session
    sess := session.Must(session.NewSession(&aws.Config{
        Region: aws.String(os.Getenv("SES_REGION")),
    }))

    svc := ses.New(sess)

    source := fmt.Sprintf("noreply@%s", os.Getenv("SES_DOMAIN"))

    input := &ses.SendEmailInput{
        Source: aws.String(source),
        Destination: &ses.Destination{
            ToAddresses: []*string{aws.String(to)},
        },
        Message: &ses.Message{
            Subject: &ses.Content{
                Data:    aws.String(subject),
                Charset: aws.String("UTF-8"),
            },
            Body: &ses.Body{
                Text: &ses.Content{
                    Data:    aws.String(body),
                    Charset: aws.String("UTF-8"),
                },
            },
        },
    }

    result, err := svc.SendEmail(input)
    if err != nil {
        return fmt.Errorf("error sending email: %v", err)
    }

    fmt.Printf("Email sent successfully: %s\n", *result.MessageId)
    return nil
}

func sendHTMLEmail(to, subject, htmlBody, textBody string) error {
    sess := session.Must(session.NewSession(&aws.Config{
        Region: aws.String(os.Getenv("SES_REGION")),
    }))

    svc := ses.New(sess)

    source := fmt.Sprintf("noreply@%s", os.Getenv("SES_DOMAIN"))

    input := &ses.SendEmailInput{
        Source: aws.String(source),
        Destination: &ses.Destination{
            ToAddresses: []*string{aws.String(to)},
        },
        Message: &ses.Message{
            Subject: &ses.Content{
                Data:    aws.String(subject),
                Charset: aws.String("UTF-8"),
            },
            Body: &ses.Body{
                Html: &ses.Content{
                    Data:    aws.String(htmlBody),
                    Charset: aws.String("UTF-8"),
                },
                Text: &ses.Content{
                    Data:    aws.String(textBody),
                    Charset: aws.String("UTF-8"),
                },
            },
        },
    }

    result, err := svc.SendEmail(input)
    if err != nil {
        return fmt.Errorf("error sending HTML email: %v", err)
    }

    fmt.Printf("HTML email sent successfully: %s\n", *result.MessageId)
    return nil
}

func main() {
    // Send welcome email
    err := sendEmail(
        "user@example.com",
        "Welcome to Greenroom!",
        "Thank you for joining Greenroom. We're excited to have you on board!",
    )
    if err != nil {
        fmt.Printf("Error: %v\n", err)
    }

    // Send HTML welcome email
    err = sendHTMLEmail(
        "user@example.com",
        "Welcome to Greenroom!",
        "<h1>Welcome to Greenroom!</h1><p>Thank you for joining us. We're excited to have you on board!</p>",
        "Welcome to Greenroom! Thank you for joining us. We're excited to have you on board!",
    )
    if err != nil {
        fmt.Printf("Error: %v\n", err)
    }
}
```

## Testing Email Sending

### Using AWS CLI

```bash
# Send a test email
aws ses send-email \
  --from "noreply@yourdomain.com" \
  --destination "ToAddresses=test@example.com" \
  --message "Subject={Data=Test Email,Charset=UTF-8},Body={Text={Data=This is a test email,Charset=UTF-8}}"

# Check sending statistics
aws ses get-send-statistics

# Check sending quota
aws ses get-send-quota
```

### Using AWS Console

1. Go to AWS SES Console
2. Navigate to "Email sending" → "Sending statistics"
3. View your sending metrics and bounce/complaint rates

## Best Practices

1. **Always use verified domains**: Only send from verified domains to avoid bounces
2. **Monitor bounce and complaint rates**: Keep them below 5% and 0.1% respectively
3. **Use appropriate sending rates**: Start with low volumes and gradually increase
4. **Implement proper error handling**: Handle SES errors gracefully in your application
5. **Use environment-specific configurations**: Different domains for dev/staging/production
6. **Monitor sending quotas**: Stay within your SES sending limits
7. **Use proper email templates**: Consistent branding and formatting
8. **Implement unsubscribe mechanisms**: Required for marketing emails

## Troubleshooting

### Common Issues

1. **"Email address not verified"**: Only verified email addresses can send emails in sandbox mode
2. **"Sending quota exceeded"**: You've hit your SES sending limits
3. **"Invalid destination"**: The recipient email address is invalid
4. **"Message rejected"**: Content violates SES policies

### Debugging

```bash
# Check SES configuration
aws ses get-identity-verification-attributes --identities yourdomain.com

# Check sending statistics
aws ses get-send-statistics

# Check bounce and complaint rates
aws ses get-identity-notification-attributes --identities yourdomain.com
```
