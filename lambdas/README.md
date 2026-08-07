# Lambda Functions

This directory contains all AWS Lambda functions for the Greenroom application, organized by business function for maintainability and scalability.

## Directory Structure

```
lambdas/
├── auth/                   # Authentication-related functions
├── notifications/          # Email/SMS notification functions
├── data-processing/        # Background data processing
├── webhooks/               # External system webhooks
├── scheduled/              # EventBridge scheduled functions
└── shared/                 # Shared utilities for lambdas
```

## Function Categories

### Authentication (`auth/`)

Lambda functions that handle authentication workflows:

- **pre-signup**: Cognito pre-signup trigger for duplicate email cleanup
- **post-signup**: Cognito post-signup actions and user initialization
- **pre-authentication**: Pre-auth validation and security checks
- **post-authentication**: Post-auth logging and session management

### Notifications (`notifications/`)

Functions responsible for sending notifications across various channels:

- **payroll-complete**: Notify stakeholders when payroll processing finishes
- **timesheet-reminder**: Automated timesheet submission reminders
- **approval-alerts**: Alert managers about pending approvals

### Data Processing (`data-processing/`)

Background processing functions for heavy computational tasks:

- **payroll-calculations**: Complex payroll calculation operations
- **report-generation**: Generate financial and operational reports
- **data-sync**: Synchronize data between external systems

### Webhooks (`webhooks/`)

Functions that handle incoming webhooks from external services:

- **stripe-events**: Process Stripe payment and subscription webhooks
- **bank-notifications**: Handle bank transaction notifications
- **third-party-integrations**: Generic webhook handlers for external APIs

### Scheduled Functions (`scheduled/`)

Time-based functions triggered by EventBridge:

- **daily-reports**: Generate and distribute daily operational reports
- **payroll-reminders**: Send automated payroll deadline reminders
- **cleanup-tasks**: Periodic data cleanup and maintenance operations

### Shared Utilities (`shared/`)

Common utilities and helpers used across multiple Lambda functions:

- **auth-helpers**: JWT validation, Cognito utilities, permission checks
- **database-utils**: Database connections, query helpers, transaction utilities
- **notification-utils**: SES email, SMS, template management utilities

## Development Guidelines

### Function Structure

Each Lambda function should follow this structure:

```
function-name/
├── src/                    # Source code
│   └── index.py           # Main handler (Python) or index.js (Node.js)
├── tests/                 # Test files
│   └── test_handler.py    # Unit tests
├── package.json           # Node.js metadata and build scripts
├── requirements.txt       # Python dependencies (if Python)
├── Dockerfile            # Container image definition
└── README.md             # Function-specific documentation
```

### Naming Conventions

- **Directories**: Use kebab-case (e.g., `pre-signup`, `payroll-complete`)
- **Files**: Follow language conventions (snake_case for Python, camelCase for Node.js)
- **Environment Variables**: Use UPPER_SNAKE_CASE
- **Function Names**: Match directory name with language conventions

### Development Workflow

1. **Create Function**: Create directory structure with required files
2. **Implement Handler**: Write the main Lambda handler function
3. **Add Tests**: Write unit tests for the function logic
4. **Document**: Update README with function-specific documentation
5. **Build**: Use `./scripts/lambda/build-all.sh` to build all functions
6. **Test**: Use `./scripts/lambda/test-functions.sh` to run tests
7. **Deploy**: Use `./scripts/lambda/deploy-function.sh` for deployment

### Error Handling

All Lambda functions should implement consistent error handling:

- Log errors with appropriate detail levels
- Return appropriate error responses
- Use dead letter queues for retry logic
- Implement circuit breakers for external service calls

### Security Guidelines

- Never hardcode secrets or credentials
- Use environment variables or AWS Secrets Manager
- Implement least-privilege IAM policies
- Validate all input parameters
- Use VPC endpoints for database and service connections

## Build and Deployment

### Local Development

```bash
# Build and package all functions (creates zip files in lambdas/build/)
./scripts/lambda/build-all.sh

# Test all functions
./scripts/lambda/test-functions.sh

# Test specific function
./scripts/lambda/test-functions.sh lambdas/auth/pre-signup

# Deploy specific function
./scripts/lambda/deploy-function.sh lambdas/auth/pre-signup

# Clean specific function build artifacts
cd lambdas/auth/pre-signup && npm run clean

# View packaged functions
ls -la lambdas/build/
```

### Build Output

The build process creates deployment-ready zip files in `lambdas/build/` with standardized naming:

- **Pattern**: `fn-{category}-{function-name}.zip`
- **Examples**:
  - `lambdas/auth/pre-signup/` → `fn-auth-pre-signup.zip`
  - `lambdas/notifications/payroll-complete/` → `fn-notifications-payroll-complete.zip`
  - `lambdas/data-processing/report-generation/` → `fn-data-processing-report-generation.zip`

Each zip file contains:

- All dependencies (Python packages from `requirements.txt`)
- Source code (`index.py` or equivalent)
- Runtime files needed for Lambda execution

The `lambdas/build/` directory is excluded from git via `.gitignore`.

### CI/CD Integration

Lambda functions are automatically deployed via GitHub Actions when changes are detected in the `lambdas/` directory. The deployment pipeline:

1. Detects changed functions
2. Runs tests for affected functions
3. Builds deployment packages
4. Updates Lambda function code via Terraform

### Terraform Integration

Lambda functions are provisioned and configured via Terraform:

- Infrastructure defined in `infrastructure/terraform/modules/lambda-function/`
- Environment-specific configurations in `infrastructure/terraform/environments/`
- Shared Lambda layers in `infrastructure/terraform/lambda-layers/`

## Monitoring and Observability

- **CloudWatch Logs**: All functions log to CloudWatch with structured logging
- **CloudWatch Metrics**: Custom metrics for business logic monitoring
- **X-Ray Tracing**: Distributed tracing for complex workflows
- **Alarms**: CloudWatch alarms for error rates and duration thresholds

## Common Patterns

### Database Connections

Use connection pooling and shared utilities from `shared/database-utils/`:

```python
from shared.database_utils import get_db_connection

def handler(event, context):
    with get_db_connection() as conn:
        # Database operations
        pass
```

### Authentication

Use shared auth helpers from `shared/auth-helpers/`:

```python
from shared.auth_helpers import validate_jwt, check_permissions

def handler(event, context):
    user = validate_jwt(event['headers']['Authorization'])
    if not check_permissions(user, 'required_permission'):
        return {'statusCode': 403, 'body': 'Forbidden'}
```

### Notifications

Use shared notification utilities from `shared/notification-utils/`:

```python
from shared.notification_utils import send_email, send_sms

def handler(event, context):
    send_email(
        to='user@example.com',
        template='payroll_complete',
        data={'payroll_id': event['payroll_id']}
    )
```
