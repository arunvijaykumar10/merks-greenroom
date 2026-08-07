# Greenroom Infrastructure

This directory contains Terraform configurations and Ansible playbooks for the Greenroom project infrastructure using a modular, environment-based approach optimized for containerized applications with full DNS management, authentication, and secure VPN access.

## Architecture Overview

The infrastructure follows a container-first architecture with comprehensive DNS, authentication, and VPN connectivity:

- **Networking**: VPC with public/private subnets, Application Load Balancer (ALB)
- **VPN Access**: OpenVPN server with SSM-based management for secure access to internal resources
- **DNS Management**: Route 53 with public/private hosted zones and SSL certificates
- **Authentication**: AWS Cognito for centralized user management across all applications
- **Container Registry**: AWS ECR for private container images
- **Compute**: ECS Fargate with separate API and App security groups for enhanced security
- **Database**: Amazon RDS PostgreSQL with automated backups and private DNS
- **Caching**: ElastiCache with Valkey for high-performance caching and private DNS
- **Load Balancing**: Application Load Balancer with SSL termination
- **Monitoring**: CloudWatch for logs and metrics
- **Security**: IAM roles, security groups with granular access control, and encryption at rest/in transit

## Public Endpoints

Each environment provides these public HTTPS endpoints:

### Development

- **App**: `https://app.greenroom-dev.tabletoplabs.studio`
- **API**: `https://api.greenroom-dev.tabletoplabs.studio`
- **Admin**: `https://admin.greenroom-dev.tabletoplabs.studio`
- **Employee**: `https://employee.greenroom-dev.tabletoplabs.studio`
- **Auth**: `https://auth.greenroom-dev.tabletoplabs.studio`
- **VPN**: `vpn.greenroom-dev.tabletoplabs.studio` (OpenVPN access, port 1443/UDP)

### Staging

- **App**: `https://app.greenroom.tabletoplabs.studio`
- **API**: `https://api.greenroom.tabletoplabs.studio`
- **Admin**: `https://admin.greenroom.tabletoplabs.studio`
- **Employee**: `https://employee.greenroom.tabletoplabs.studio`
- **Auth**: `https://auth.greenroom.tabletoplabs.studio`
- **VPN**: `vpn.greenroom.tabletoplabs.studio` (OpenVPN access, port 1443/UDP)

## Internal DNS Resolution

Private services use internal DNS for secure, high-performance connectivity:

- **Database**: `db.greenroom-dev.internal` / `db.greenroom-stage.internal`
- **Cache**: `cache.greenroom-dev.internal` / `cache.greenroom-stage.internal`
- **Load Balancer**: `alb.greenroom-dev.internal` / `alb.greenroom-stage.internal`

**VPN Access**: All internal resources are accessible via VPN with split tunneling (only internal traffic routed through VPN).

## Directory Structure

```
infrastructure/
├── terraform/
│   ├── global/           # Global resources (S3, DynamoDB)
│   ├── shared/           # Shared configurations and data
│   ├── modules/          # Reusable Terraform modules
│   │   ├── networking/   # VPC, subnets, ALB, security groups
│   │   ├── route53/      # DNS management, SSL certificates
│   │   ├── cognito/      # User authentication and authorization
│   │   ├── vpn/          # VPN server infrastructure (EC2, security groups)
│   │   ├── rds/         # PostgreSQL database
│   │   ├── ecr/         # Container registry
│   │   ├── ecs/         # ECS Fargate cluster and services
│   │   └── elasticache/ # Valkey cache cluster
│   └── environments/    # Environment-specific configurations
│       ├── dev/         # Development environment
│       └── staging/     # Staging environment
├── ansible/             # VPN configuration and management
│   ├── playbooks/       # Ansible playbooks for VPN deployment
│   ├── roles/           # Reusable Ansible roles (OpenVPN, security)
│   ├── inventories/     # Environment-specific inventories and client configs
│   ├── README.md        # Ansible-specific documentation
│   └── VPN_CLIENT_MANAGEMENT.md  # VPN client management procedures
└── README.md
```

## Modules

### Networking Module (`modules/networking/`)

Creates the foundational networking infrastructure:

- **VPC**: Virtual Private Cloud with configurable CIDR
- **Subnets**: Public, private, and database subnets across AZs
- **Gateways**: Internet Gateway and NAT Gateway(s) for outbound connectivity
- **Application Load Balancer**: HTTP/HTTPS traffic distribution with SSL termination
- **Security Groups**: Web, database, default, and VPN security groups
- **Route Tables**: Proper routing for public and private subnets

Key features:

- Configurable single or multiple NAT gateways
- ALB with health checks and SSL support
- Auto-scaling target groups for ECS integration
- SSL termination at the load balancer level

### VPN Module (`modules/vpn/`)

Secure VPN infrastructure for accessing internal resources:

- **EC2 Instance**: Ubuntu-based OpenVPN server on ARM Graviton processors
- **Security Groups**: Granular access control for VPN server and client traffic
- **SSM Access**: AWS Session Manager for secure, SSH-free server management
- **DNS Integration**: Route53 CNAME records for branded VPN endpoint
- **Client Management**: S3 bucket for Ansible-based client configuration management

Key features:

- **Zero SSH Attack Surface**: No SSH keys or exposed SSH ports
- **SSM-Only Access**: All server management via AWS IAM-controlled Session Manager
- **Split Tunneling**: Only internal traffic (10.0.0.0/16) routed through VPN
- **VPC DNS Integration**: Direct access to VPC DNS resolver (10.0.0.2)
- **Comprehensive Access**: VPN server can access all internal services
- **Client Configurations**: Automated .ovpn file generation via Ansible

### Route 53 Module (`modules/route53/`)

Comprehensive DNS management with SSL certificates:

- **Public Hosted Zone**: External DNS resolution for public endpoints
- **Private Hosted Zone**: Internal DNS resolution within VPC
- **SSL Certificates**: Automated ACM certificate creation and validation
- **DNS Records**: CNAME records for all application, service, and VPN endpoints
- **Auth Integration**: CNAME mapping for Cognito authentication domain

Key features:

- Automatic SSL certificate creation with DNS validation
- Public CNAMEs for app/api/admin/employee/vpn subdomains → ALB/VPN
- Private CNAMEs for cache/database → direct service endpoints
- Auth subdomain → Cognito hosted UI
- Configurable TTL settings for different record types

### Cognito Module (`modules/cognito/`)

Centralized authentication and user management:

- **User Pool**: Email-based authentication with configurable security policies
- **App Clients**: Separate clients for web applications and API services
- **Hosted UI**: Auto-generated authentication domain with custom branding
- **Security Features**: MFA, advanced security monitoring, password policies
- **OAuth Support**: Full OAuth 2.0/OIDC flows with callback/logout URLs

Key features:

- Environment-specific user pools for isolation
- Configurable password policies and MFA settings
- Web client for frontend applications (no client secret)
- API client for backend services (with client secret)
- Integration with Route 53 for branded auth subdomain
- Automatic environment variable injection into ECS containers

### RDS Module (`modules/rds/`)

Manages PostgreSQL database infrastructure:

- **Instance**: Configurable PostgreSQL instance with auto-scaling storage
- **Security**: Security groups with API service access and VPN connectivity
- **Backup**: Automated backups with configurable retention
- **Monitoring**: CloudWatch logs and Performance Insights
- **High Availability**: Multi-AZ deployment options
- **DNS Integration**: Private DNS record for internal connectivity

Key features:

- AWS Secrets Manager integration for password management
- GP3 storage with unlimited autoscaling
- API security group access for direct application connectivity
- VPN server access for administrative tasks
- Internal DNS resolution via `db.{environment}.internal`

### ECR Module (`modules/ecr/`)

Container registry for application images:

- **Repository**: Private ECR repository with encryption
- **Lifecycle**: Automated image cleanup policies
- **Security**: Vulnerability scanning on push
- **Access Control**: IAM-based repository policies

Key features:

- Configurable image mutability (MUTABLE/IMMUTABLE)
- Lifecycle policies for cost optimization
- Integration with ECS for seamless deployments

### ElastiCache Module (`modules/elasticache/`)

High-performance caching with Valkey (Redis-compatible):

- **Cache Cluster**: Valkey cluster configuration with VPC integration
- **Security**: Encryption at rest and in transit with security groups
- **Monitoring**: CloudWatch logs and metrics
- **Backup**: Automated snapshots with configurable retention
- **DNS Integration**: Private DNS record for internal connectivity

Key features:

- Single-node or clustered configurations
- Parameter groups for performance tuning
- API security group access for direct application connectivity
- VPN server access for administrative tasks
- Internal DNS resolution via `cache.{environment}.internal`

### ECS Module (`modules/ecs/`)

Container orchestration with ECS Fargate and enhanced security:

- **Cluster**: ECS cluster with Container Insights
- **Services**: Auto-scaling ECS services with rolling deployments
- **Security Groups**: Separate security groups for API and App services
- **Task Definitions**: Container specifications with comprehensive environment variables
- **IAM**: Execution and task roles with appropriate permissions
- **Auto Scaling**: CPU and memory-based auto-scaling policies
- **Integration**: Full integration with Cognito, RDS, ElastiCache, and VPN

Key features:

- **API Security Group**: Direct access to RDS and ElastiCache
- **App Security Group**: Web traffic and VPN access
- **VPN Connectivity**: Both API and App services accessible via VPN
- Serverless Fargate compute for cost efficiency
- Integration with ALB for load balancing
- Auto-scaling based on CloudWatch metrics
- Secrets Manager integration for sensitive data

## VPN Infrastructure

### OpenVPN Server

- **Instance**: Ubuntu 22.04 LTS on ARM64 (t4g.micro)
- **Access Method**: AWS SSM Session Manager (no SSH)
- **Network**: 10.8.0.0/24 for VPN clients
- **Protocol**: UDP port 1443 (customizable)
- **DNS**: VPC resolver (10.0.0.2) + Google DNS (8.8.8.8) fallback

### Security Model

- **Split Tunneling**: Only VPC traffic (10.0.0.0/16) routed through VPN
- **Comprehensive Access**: VPN server security group has access to:
  - API services (ECS API security group)
  - App services (ECS App security group)
  - Database (RDS PostgreSQL)
  - Cache (ElastiCache Valkey)
- **Client Access**: VPN clients inherit access to all internal resources
- **Zero SSH**: No SSH keys, all management via SSM

### Client Configuration

Generated .ovpn files include:

```
# VPN Server
remote vpn.greenroom-dev.tabletoplabs.studio 1443

# Split tunneling - only route VPC traffic
route 10.0.0.0 255.255.0.0

# DNS configuration
dhcp-option DNS 10.0.0.2
dhcp-option DNS 8.8.8.8
```

## Environments

### Development (`environments/dev/`)

Optimized for development and cost efficiency:

- **RDS**: `db.t4g.micro` instance with minimal storage and 1-day backups
- **ECS**: 256 CPU, 512MB memory, single task (1-3 scaling)
- **Cache**: `cache.t4g.micro` single node with minimal snapshots
- **VPN**: `t4g.micro` single instance with 10 max clients
- **Networking**: Single NAT gateway for cost optimization
- **Cognito**: MFA disabled, audit security mode for easier development
- **DNS**: Short TTL for quick testing iterations

### Staging (`environments/staging/`)

Production-like configuration for testing:

- **RDS**: `db.t4g.small` instance with 7-day backups and deletion protection
- **ECS**: 512 CPU, 1024MB memory, 2 tasks (1-6 scaling)
- **Cache**: `cache.t4g.small` single node with encryption in transit
- **VPN**: `t4g.small` instance with enhanced monitoring
- **Networking**: Multiple NAT gateways for high availability
- **Cognito**: MFA required, enforced security mode for production-like testing
- **DNS**: Standard TTL for realistic performance testing

## Application Integration

### Environment Variables

ECS containers automatically receive comprehensive environment variables:

```bash
# Database Connection (via internal DNS)
DB_HOST=db.greenroom-dev.internal
DB_PORT=5432

# Cache Connection (via internal DNS)
CACHE_HOST=cache.greenroom-dev.internal
CACHE_PORT=6379

# Cognito Authentication
COGNITO_USER_POOL_ID=us-east-2_xxxxxxxxx
COGNITO_WEB_CLIENT_ID=xxxxxxxxxxxxxxxxx
COGNITO_API_CLIENT_ID=xxxxxxxxxxxxxxxxx
COGNITO_REGION=us-east-2
COGNITO_DOMAIN=greenroom-dev-auth
AUTH_BASE_URL=https://greenroom-dev-auth.auth.us-east-2.amazoncognito.com

# Custom application variables
NODE_ENV=development
LOG_LEVEL=debug
PORT=3000
```

### Authentication Integration

Applications can integrate with Cognito using the provided configuration:

```javascript
// Frontend (Web Client)
const cognitoConfig = {
  userPoolId: process.env.COGNITO_USER_POOL_ID,
  userPoolWebClientId: process.env.COGNITO_WEB_CLIENT_ID,
  region: process.env.COGNITO_REGION,
  authDomain: process.env.AUTH_BASE_URL
};

// Backend (API Client)
const cognitoApiConfig = {
  userPoolId: process.env.COGNITO_USER_POOL_ID,
  clientId: process.env.COGNITO_API_CLIENT_ID,
  region: process.env.COGNITO_REGION
};
```

### Database Connection

Access PostgreSQL using internal DNS:

```javascript
const dbConfig = {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: 'greenroom',
  // Credentials from AWS Secrets Manager
};
```

### Cache Connection

Connect to Valkey cache using internal DNS:

```javascript
const redisConfig = {
  host: process.env.CACHE_HOST,
  port: process.env.CACHE_PORT,
  // Redis-compatible commands
};
```

## Security

### Network Security

- **Network Isolation**: Private subnets for application and database tiers
- **Security Group Separation**: Distinct groups for API services, App services, and VPN
- **VPN Access Control**: Granular access patterns for internal resource connectivity
- **DNS Security**: Private hosted zone for internal service discovery

### Access Control

- **API Services**: Direct database and cache access via security groups
- **App Services**: Web traffic and VPN connectivity
- **VPN Server**: Comprehensive access to all internal services
- **SSM Access**: Role-based access to VPN server management

### Data Protection

- **Authentication**: Centralized user management with configurable security policies
- **Encryption**: At-rest and in-transit encryption for all data stores
- **IAM**: Role-based access with minimal permissions
- **Secrets Management**: AWS Secrets Manager for sensitive data
- **SSL/TLS**: End-to-end encryption with automated certificate management

## VPN Access & Management

### Connecting to VPN

1. **Get .ovpn File**: Obtain your client configuration file
2. **Install OpenVPN Client**: Use official OpenVPN Connect or compatible client
3. **Import Configuration**: Load your .ovpn file
4. **Connect**: Connect to access internal resources

### VPN Server Management

```bash
# Access VPN server via SSM (no SSH keys needed)
aws ssm start-session --target i-xxxxxxxxx

# Check OpenVPN status
sudo systemctl status openvpn-server@server

# View VPN logs
sudo journalctl -u openvpn-server@server -f

# List connected clients
sudo cat /var/log/openvpn/openvpn-status.log
```

### Client Management via Ansible

```bash
# Deploy VPN configuration
cd infrastructure/ansible
mise exec -- ansible-playbook -i inventories/development playbooks/deploy-openvpn.yml

# Generate new client certificates
mise exec -- ansible-playbook -i inventories/development playbooks/manage-vpn-clients.yml
```

**📋 For detailed VPN client management instructions, see: [`ansible/VPN_CLIENT_MANAGEMENT.md`](ansible/VPN_CLIENT_MANAGEMENT.md)**

## Monitoring

- **CloudWatch Logs**: Centralized logging for all services including VPN
- **Container Insights**: ECS cluster and service metrics
- **Performance Insights**: Database query performance monitoring
- **VPN Monitoring**: OpenVPN connection logs and client activity
- **Auto Scaling Metrics**: CPU and memory utilization tracking
- **DNS Monitoring**: Route 53 health checks and query logging
- **Authentication Monitoring**: Cognito user activity and security events

## Deployment Workflow

1. **Build Container**:

   ```bash
   docker build -t greenroom-app .
   ```

2. **Push to ECR**:

   ```bash
   aws ecr get-login-password --region us-east-2 | \
     docker login --username AWS --password-stdin <ecr_repository_url>
   docker tag greenroom-app:latest <ecr_repository_url>:latest
   docker push <ecr_repository_url>:latest
   ```

3. **Update ECS Service**:

   ```bash
   aws ecs update-service --cluster <cluster_name> --service <service_name> --force-new-deployment
   ```

4. **Access Applications**:
   - **Public URLs**: Use the branded domain endpoints
   - **VPN Access**: Connect via OpenVPN for internal resource access
   - **Authentication**: Direct users to the auth subdomain
   - **APIs**: Use internal DNS for service-to-service communication

## Cost Optimization

- **Development**: Minimal instance sizes and single-node configurations
- **Staging**: Balanced performance and cost with right-sized instances
- **VPN**: ARM-based Graviton instances for better price/performance
- **Auto Scaling**: Dynamic resource allocation based on demand
- **Storage**: GP3 with unlimited autoscaling for cost-effective growth
- **DNS**: Efficient TTL settings to minimize query costs
- **NAT Gateways**: Single gateway in dev, multiple in staging for HA

## Getting Started

1. **Initialize Global Resources**:

   ```bash
   cd terraform/global
   terraform init
   terraform apply
   ```

2. **Deploy Environment**:

   ```bash
   cd ../environments/dev
   cp terraform.tfvars.example terraform.tfvars
   # Edit terraform.tfvars as needed
   terraform init
   terraform apply
   ```

3. **Configure VPN** (if enabled):

      ```bash
   cd ../../ansible
   mise exec -- ansible-playbook -i inventories/development playbooks/deploy-openvpn.yml

   # Generate client certificates (see VPN_CLIENT_MANAGEMENT.md for details)
   mise exec -- ansible-playbook -i inventories/development playbooks/manage-vpn-clients.yml
   ```

4. **Configure DNS** (if using external domain):
   - Update your domain's nameservers to use Route 53
   - Or create CNAME records pointing to the provided endpoints

5. **Build and Deploy Container**:

   ```bash
   # Get ECR repository URL from Terraform outputs
   ECR_URL=$(terraform output -raw ecr_repository_url)

   # Login and push
   aws ecr get-login-password --region us-east-2 | \
     docker login --username AWS --password-stdin $ECR_URL
   docker build -t greenroom-app .
   docker tag greenroom-app:latest $ECR_URL:latest
   docker push $ECR_URL:latest
   ```

6. **Access Your Application**:

   ```bash
   # Get all endpoints including VPN
   terraform output deployment_info
   terraform output vpn_access_notes
   ```

## Authentication Setup

1. **Access Cognito Console**: Use the provided auth URL or AWS Console
2. **Create Test Users**: Add users for testing via Cognito User Pool
3. **Configure Applications**: Use the provided client IDs and endpoints
4. **Test Authentication**: Verify login flows work across all applications

## VPN Setup

1. **Deploy VPN Infrastructure**: Ensure VPN is enabled in terraform.tfvars
2. **Configure OpenVPN**: Run Ansible playbooks to set up OpenVPN server
3. **Generate Client Certificates**: Use Ansible to create .ovpn files
4. **Distribute Clients**: Securely share .ovpn files with team members
5. **Test Connectivity**: Verify access to internal resources via VPN

## Next Steps

- Configure application-specific monitoring and alerting
- Set up CI/CD pipeline for automated deployments
- Implement blue-green deployment strategies
- Add WAF and additional security layers for production
- Configure custom Cognito triggers for advanced authentication flows
- Set up DNS health checks and failover routing
- Implement VPN client certificate rotation procedures
- Configure centralized logging for VPN access patterns
