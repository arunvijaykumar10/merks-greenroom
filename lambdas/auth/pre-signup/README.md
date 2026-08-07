# Cognito Pre-Signup Lambda Function

## Overview

This Lambda function serves as a Cognito pre-signup trigger that handles email address conflicts by cleaning up unconfirmed users with the same email address.

## Functionality

When a new user attempts to sign up with an email address that already exists in the user pool:

1. **Email Check**: Searches for existing users with the same email address
2. **Status Verification**: Checks if the existing user is in `UNCONFIRMED` status
3. **Cleanup**: If unconfirmed, deletes the existing user to allow the new signup to proceed
4. **Error Handling**: Allows Cognito to handle confirmed users naturally (returns UserAlreadyExistsException)

## Environment Variables

- `USER_POOL_ID`: The Cognito User Pool ID (automatically provided by Cognito trigger)

## IAM Permissions Required

The Lambda execution role needs the following Cognito permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "cognito-idp:ListUsers",
        "cognito-idp:AdminDeleteUser"
      ],
      "Resource": "arn:aws:cognito-idp:*:*:userpool/*"
    }
  ]
}
```

## Deployment

### Using Terraform

This function is deployed via Terraform as part of the Cognito module configuration.

### Manual Deployment

```bash
# Clean previous builds (optional)
npm run clean

# Build the function
npm run build

# Package for deployment
npm run package

# Deploy to AWS Lambda
npm run deploy
```

### Container Deployment

```bash
# Build the container image
docker build -t cognito-pre-signup .

# Tag for ECR
docker tag cognito-pre-signup:latest <account-id>.dkr.ecr.<region>.amazonaws.com/cognito-pre-signup:latest

# Push to ECR
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/cognito-pre-signup:latest
```

## Testing

The function can be tested with a sample Cognito pre-signup event:

```json
{
  "version": "1",
  "region": "us-east-1",
  "userPoolId": "us-east-1_XXXXXXXXX",
  "userName": "test-user",
  "callerContext": {
    "awsSdkVersion": "aws-sdk-unknown-version",
    "clientId": "XXXXXXXXXXXXXXXXXXXXXXXXXX"
  },
  "triggerSource": "PreSignUp_SignUp",
  "request": {
    "userAttributes": {
      "email": "user@example.com"
    }
  },
  "response": {}
}
```

## Error Handling

- All errors are logged but do not prevent the signup process
- Returns the original event to allow Cognito to proceed with its normal flow
- Allows Cognito to handle edge cases like confirmed users naturally
