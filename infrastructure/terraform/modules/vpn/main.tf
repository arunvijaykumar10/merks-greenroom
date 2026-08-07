locals {
  name_prefix = "${var.organization}-${var.project_name}-${var.environment}"
}

# ==============================================================================
# Data Sources
# ==============================================================================

# Get the latest Ubuntu LTS AMI for ARM64 (Graviton)
data "aws_ami" "ubuntu_lts" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-arm64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }

  filter {
    name   = "architecture"
    values = ["arm64"]
  }
}

# Get current AWS region for IAM policies
data "aws_region" "current" {}

# Get current AWS account ID for IAM policies
data "aws_caller_identity" "current" {}

# ==============================================================================
# Security Group (Enhanced for VPN client access)
# ==============================================================================

# S3 bucket for Ansible SSM session management and file transfers
# This bucket is used by Ansible's aws_ssm connection plugin, not VPN-specific
resource "aws_s3_bucket" "ansible_ssm_bucket" {
  bucket_prefix = "${local.name_prefix}-ansible-ssm-"
  force_destroy = true

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-ansible-ssm-bucket"
    Type = "ansible-infrastructure"
    Purpose = "ansible-ssm-plugin-operations"
    Scope = "multi-instance"
  })
}

resource "aws_s3_bucket_versioning" "ansible_ssm_bucket" {
  bucket = aws_s3_bucket.ansible_ssm_bucket.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "ansible_ssm_bucket" {
  bucket = aws_s3_bucket.ansible_ssm_bucket.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "ansible_ssm_bucket" {
  bucket = aws_s3_bucket.ansible_ssm_bucket.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_security_group" "vpn" {
  name_prefix = "${local.name_prefix}-vpn-ssm-"
  description = "Security group for VPN server (SSM access only)"
  vpc_id      = var.vpc_id

  # OpenVPN access from anywhere (only exposed port)
  ingress {
    description = "OpenVPN Custom Port"
    from_port   = var.openvpn_port
    to_port     = var.openvpn_port
    protocol    = var.openvpn_protocol
    cidr_blocks = ["0.0.0.0/0"]
  }

  # Allow VPN clients to communicate with VPN server
  ingress {
    description = "VPN Client Traffic"
    from_port   = 0
    to_port     = 65535
    protocol    = "tcp"
    cidr_blocks = [var.vpn_client_cidr]
  }

  ingress {
    description = "VPN Client Traffic UDP"
    from_port   = 0
    to_port     = 65535
    protocol    = "udp"
    cidr_blocks = [var.vpn_client_cidr]
  }

  # Allow traffic from VPC subnets for return traffic
  ingress {
    description = "VPC Return Traffic"
    from_port   = 0
    to_port     = 65535
    protocol    = "tcp"
    cidr_blocks = [var.vpc_cidr]
  }

  ingress {
    description = "VPC Return Traffic UDP"
    from_port   = 0
    to_port     = 65535
    protocol    = "udp"
    cidr_blocks = [var.vpc_cidr]
  }

  # Allow all outbound traffic (required for SSM communication and package updates)
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-vpn-ssm-sg"
    Type = "vpn-security-group"
    AccessMethod = "SSM"
  })

  lifecycle {
    create_before_destroy = true
  }
}

# ==============================================================================
# IAM Role for VPN Server (Enhanced for SSM)
# ==============================================================================

# IAM role for EC2 instance (already has SSM access)
resource "aws_iam_role" "vpn_role" {
  name = "${local.name_prefix}-vpn-ssm-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ec2.amazonaws.com"
        }
      }
    ]
  })

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-vpn-ssm-role"
    Type = "vpn-iam-role"
    AccessMethod = "SSM"
  })
}

# IAM policy for Route53 access (for private DNS resolution)
resource "aws_iam_policy" "vpn_route53_policy" {
  name        = "${local.name_prefix}-vpn-route53-policy"
  description = "Policy for VPN server to access private Route53 zones"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "route53:GetChange",
          "route53:ListHostedZones",
          "route53:ListResourceRecordSets"
        ]
        Resource = "*"
      }
    ]
  })

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-vpn-route53-policy"
    Type = "vpn-iam-policy"
  })
}

# Attach the Route53 policy to the role
resource "aws_iam_role_policy_attachment" "vpn_route53_attachment" {
  role       = aws_iam_role.vpn_role.name
  policy_arn = aws_iam_policy.vpn_route53_policy.arn
}

# Attach AWS managed policy for SSM access
resource "aws_iam_role_policy_attachment" "vpn_ssm_attachment" {
  role       = aws_iam_role.vpn_role.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

# S3 access policy for Ansible SSM operations
resource "aws_iam_role_policy" "ansible_ssm_s3_access" {
  name = "${local.name_prefix}-ansible-ssm-s3-access"
  role = aws_iam_role.vpn_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject",
          "s3:ListBucket",
          "s3:GetBucketLocation"
        ]
        Resource = [
          aws_s3_bucket.ansible_ssm_bucket.arn,
          "${aws_s3_bucket.ansible_ssm_bucket.arn}/*"
        ]
      }
    ]
  })
}

# Instance profile
resource "aws_iam_instance_profile" "vpn_profile" {
  name = "${local.name_prefix}-vpn-ssm-profile"
  role = aws_iam_role.vpn_role.name

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-vpn-ssm-profile"
    Type = "vpn-instance-profile"
    AccessMethod = "SSM"
  })
}

# ==============================================================================
# DevOps Team SSM Access Policy
# ==============================================================================

# SSM access policy for DevOps team
resource "aws_iam_policy" "devops_ssm_access" {
  count = var.devops_group_name != "" ? 1 : 0

  name        = "${local.name_prefix}-devops-ssm-vpn-access"
  description = "Allow DevOps team to SSM into VPN servers"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "ssm:StartSession"
        ]
        Resource = [
          "arn:aws:ec2:${data.aws_region.current.name}:${data.aws_caller_identity.current.account_id}:instance/*"
        ]
        Condition = {
          StringEquals = {
            "ssm:resourceTag/SSMManaged" = "true"
          }
        }
      },
      {
        Effect = "Allow"
        Action = [
          "ssm:DescribeInstanceInformation",
          "ssm:DescribeSessions",
          "ssm:GetConnectionStatus"
        ]
        Resource = "*"
      }
    ]
  })

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-devops-ssm-vpn-access"
    Type = "devops-iam-policy"
    Purpose = "SSM-VPN-Access"
  })
}

# Data source to find existing DevOps group
data "aws_iam_group" "devops" {
  count      = var.devops_group_name != "" ? 1 : 0
  group_name = var.devops_group_name
}

# Attach policy to existing DevOps group
resource "aws_iam_group_policy_attachment" "devops_ssm" {
  count      = var.devops_group_name != "" ? 1 : 0
  group      = data.aws_iam_group.devops[0].group_name
  policy_arn = aws_iam_policy.devops_ssm_access[0].arn
}

# ==============================================================================
# EC2 Instance (SSM-enabled, no SSH keys)
# ==============================================================================

resource "aws_instance" "vpn" {
  ami                     = data.aws_ami.ubuntu_lts.id
  instance_type          = var.instance_type
  vpc_security_group_ids = [aws_security_group.vpn.id]
  subnet_id              = var.public_subnet_id
  iam_instance_profile   = aws_iam_instance_profile.vpn_profile.name

  # No SSH key - SSM access only
  # key_name = aws_key_pair.vpn_key.key_name  # REMOVED

  # Associate public IP (needed for OpenVPN clients)
  associate_public_ip_address = true

  # Disable source/destination checking to allow routing VPN traffic
  source_dest_check = false

  # EBS root volume configuration
  root_block_device {
    volume_type           = "gp3"
    volume_size           = var.root_volume_size
    iops                  = var.root_volume_iops
    throughput            = var.root_volume_throughput
    encrypted             = true
    delete_on_termination = true

    tags = merge(var.common_tags, {
      Name = "${local.name_prefix}-vpn-root-volume"
      Type = "vpn-ebs-volume"
    })
  }

  # Enhanced user data for SSM and security
  user_data = base64encode(templatefile("${path.module}/user_data.sh", {
    hostname = "vpn-${var.environment}"
  }))

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-vpn-server"
    Type = "vpn-server"
    Role = "vpn"
    SSMManaged = "true"  # Required for DevOps SSM access policy
    AccessMethod = "SSM"
  })

  lifecycle {
    create_before_destroy = false
    ignore_changes       = [ami] # Prevent recreation on AMI updates
  }
}