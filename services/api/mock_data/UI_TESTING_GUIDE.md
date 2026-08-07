# UI Testing Guide - Complete Mock Data

## Overview
This guide provides complete mock data for UI testing on localhost, including user credentials, complete company setups, bank configurations, signatures, and union setups.

## Quick Setup for UI Testing

### 1. Complete Setup (Database + Cognito)
```bash
# Complete setup: database + Cognito users
rails mock:setup_complete
```

### 2. Individual Setup Steps
```bash
# Seed database only
rails mock:seed_complete

# Create Cognito users only (requires AWS credentials)
rails mock:create_cognito_users

# Delete Cognito users only
rails mock:delete_cognito_users
```

### 3. Environment Variables Required
```bash
# Add to your .env file
AWS_REGION=us-east-1
COGNITO_USER_POOL_ID=your_user_pool_id
COGNITO_ACCESS_KEY_ID=your_access_key
COGNITO_SECRET_ACCESS_KEY=your_secret_key
```

### 2. Access UI on Localhost
- **Admin Portal**: http://localhost:3001
- **Client Portal**: http://localhost:3002  
- **Employee Portal**: http://localhost:3003
- **API**: http://localhost:3000

## Test User Credentials

### Company Owners
- **Sarah Johnson**: `sarah.johnson@mock-theater.com` / `MockPass123!`
  - Owns: Broadway Dreams Productions (Approved), Incomplete Theater Co
- **Robert Director**: `robert.director@mock-broadway.com` / `MockPass123!`
  - Owns: Pending Review Productions, Rejected Theater LLC

### Company Managers
- **John Smith**: `john.smith@mock-theater.com` / `MockPass123!`
  - Role: General Manager (BDP-001, ITC-001)
- **Emily Davis**: `emily.davis@mock-theater.com` / `MockPass123!`
  - Role: Company Manager (BDP-001)
- **Amanda Producer**: `amanda.producer@mock-broadway.com` / `MockPass123!`
  - Role: Producer (PRP-001, RTL-001)
- **James Finance**: `james.finance@mock-broadway.com` / `MockPass123!`
  - Role: Finance Director/Manager (PRP-001)

### Employees
- **Michael Brown**: `michael.brown@mock-theater.com` / `MockPass123!`
  - Role: Actor (BDP-001)
- **Lisa Wilson**: `lisa.wilson@mock-theater.com` / `MockPass123!`
  - Role: Stage Manager (BDP-001)
- **David Miller**: `david.miller@mock-theater.com` / `MockPass123!`
  - Role: Musician (BDP-001)
- **Kevin Tech**: `kevin.tech@mock-theater.com` / `MockPass123!`
  - Role: Sound Technician (ITC-001)
- **Maria Performer**: `maria.performer@mock-broadway.com` / `MockPass123!`
  - Role: Actor (RTL-001)

### Inactive User
- **Rachel Assistant**: `rachel.assistant@mock-theater.com` / `MockPass123!`
  - Role: Assistant/Associate General Manager (BDP-001)
  - Status: Inactive

## Company Test Scenarios

### 1. Broadway Dreams Productions (BDP-001) - APPROVED
- **Status**: Complete & Approved
- **Owner**: Sarah Johnson
- **Bank**: Mock National Bank (Checking: 9876543210)
- **Payroll**: Weekly, Fridays, Check #1001+
- **Union**: Actors' Equity Association (29 Hour Reading)
- **Address**: 123 Broadway Street, Suite 456, New York, NY 10001
- **Signature**: Single signature configured
- **Test Cases**: 
  - View approved company details
  - Manage payroll for approved company
  - Add/manage employees
  - Generate reports

### 2. Pending Review Productions (PRP-001) - PENDING
- **Status**: Complete & Pending Review
- **Owner**: Robert Director
- **Bank**: Mock Community Bank (Checking: 1234567890)
- **Payroll**: Bi-weekly, Fridays, Check #3001+
- **Union**: Actors' Equity Association (Off-Broadway Agreement)
- **Address**: 456 Theater Avenue, New York, NY 10002
- **Signature**: Double signature configured
- **Test Cases**:
  - Super admin review/approval workflow
  - Company owner waiting for approval
  - Cannot process payroll until approved

### 3. Rejected Theater LLC (RTL-001) - REJECTED
- **Status**: Complete but Rejected
- **Owner**: Robert Director
- **Bank**: Mock Regional Bank (Savings: 5555666677) - Not approved
- **Payroll**: Monthly, Last Friday, Check #4001+ - Not approved
- **Union**: Non-union
- **Address**: 789 Performance Plaza, Brooklyn, NY 11201
- **Signature**: Single signature configured
- **Rejection Reason**: "Missing required union documentation. Please resubmit with complete union agreements."
- **Test Cases**:
  - View rejection reasons
  - Edit and resubmit company
  - Handle rejected company workflow

### 4. Incomplete Theater Co (ITC-001) - INCOMPLETE
- **Status**: Partial completion, not submitted
- **Owner**: Sarah Johnson
- **Configurations**: Only payroll config (not approved)
- **Missing**: Bank config, union config, address, signatures
- **Test Cases**:
  - Complete company setup workflow
  - Step-by-step company configuration
  - Validation and error handling
  - Submit for review process

## UI Testing Workflows

### Authentication Testing
1. Login with different user types
2. Test password validation
3. Test inactive user handling
4. Test super admin vs regular user access

### Company Management Testing
1. **Complete Company Setup** (using ITC-001)
   - Add bank account details
   - Configure payroll settings
   - Set up union configurations
   - Add company address
   - Upload signatures
   - Submit for review

2. **Company Review Process** (using PRP-001)
   - Super admin login
   - Review pending companies
   - Approve/reject with notes
   - Test notification workflows

3. **Approved Company Operations** (using BDP-001)
   - Manage employees
   - Process payroll
   - Generate reports
   - Update company settings

4. **Rejected Company Handling** (using RTL-001)
   - View rejection reasons
   - Edit company details
   - Resubmit for review
   - Track resubmission status

### User Management Testing
1. **Multi-Company Access**
   - Login as John Smith (2 companies)
   - Login as Amanda Producer (2 companies)
   - Test company switching
   - Verify proper data scoping

2. **Role-Based Access**
   - Test admin vs employee permissions
   - Verify feature access by role
   - Test company-specific permissions

3. **User Status Testing**
   - Test active user workflows
   - Test inactive user restrictions (Rachel Assistant)

### Bank Account Testing
1. **Different Account Types**
   - Checking accounts (BDP-001, PRP-001)
   - Savings account (RTL-001)
   - Test validation rules

2. **Bank Configuration States**
   - Approved bank configs
   - Pending approval configs
   - Test authorization workflows

### Signature Testing
1. **Single Signature** (BDP-001, RTL-001)
   - Upload and manage single signature
   - Test signature validation

2. **Double Signature** (PRP-001)
   - Upload primary and secondary signatures
   - Test dual signature requirements
   - Validate both signatures present

### Union Configuration Testing
1. **Union Companies**
   - Actors' Equity Association setups
   - Different agreement types
   - Test union-specific workflows

2. **Non-Union Companies**
   - Non-union configuration (RTL-001)
   - Test non-union workflows

## API Testing with UI Data

### GraphQL Queries to Test
```graphql
# Get user profile with companies
query GetUserProfile {
  userProfile {
    id
    fullName
    email
    companies {
      id
      name
      code
      reviewStatus
    }
  }
}

# Get company details
query GetCompany($id: ID!) {
  company(id: $id) {
    id
    name
    code
    bankConfig {
      bankName
      accountType
      approved
    }
    payrollConfig {
      frequency
      approved
    }
    unionConfig {
      unionType
      unionName
    }
  }
}
```

### Test Authentication Headers
```bash
# Use JWT tokens for API testing
curl -H "Authorization: Bearer <jwt_token>" \
     -H "Content-Type: application/json" \
     http://localhost:3000/graphql
```

## Reset and Cleanup

### Complete Cleanup
```bash
# Complete cleanup: database + Cognito
rails mock:cleanup_complete

# Complete re-setup
rails mock:setup_complete
```

### Individual Cleanup
```bash
# Reset database only
rails mock:reset

# Delete Cognito users only
rails mock:delete_cognito_users

# Re-seed complete data
rails mock:seed_complete
```

### View Current State
```bash
# List all mock users
rails mock:list

# View company statuses
rails mock:companies

# Super admin view
rails mock:admin_view
```

## Troubleshooting

### Common Issues
1. **Login failures**: Verify user is active and password is correct
2. **Company access denied**: Check user's company memberships
3. **Missing configurations**: Use complete mock data file
4. **Permission errors**: Verify user roles and company associations

### Debug Commands
```bash
# Check user exists and is active
rails console
> UserProfile.find_by(email: 'sarah.johnson@mock-theater.com')

# Check company configurations
> Company.find_by(code: 'BDP-001').bank_config
```

This complete mock data system provides realistic, comprehensive test scenarios for thorough UI testing of all Greenroom features.