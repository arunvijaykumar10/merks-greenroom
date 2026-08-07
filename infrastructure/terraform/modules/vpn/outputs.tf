# ==============================================================================
# Instance Information
# ==============================================================================

output "instance_id" {
  description = "ID of the VPN server instance"
  value       = aws_instance.vpn.id
}

output "instance_public_ip" {
  description = "Public IP address of the VPN server"
  value       = aws_instance.vpn.public_ip
}

output "instance_private_ip" {
  description = "Private IP address of the VPN server"
  value       = aws_instance.vpn.private_ip
}

output "instance_public_dns" {
  description = "Public DNS name of the VPN server"
  value       = aws_instance.vpn.public_dns
}

# ==============================================================================
# Security Group Information
# ==============================================================================

output "security_group_id" {
  description = "ID of the VPN server security group"
  value       = aws_security_group.vpn.id
}

output "security_group_arn" {
  description = "ARN of the VPN server security group"
  value       = aws_security_group.vpn.arn
}

# ==============================================================================
# VPN Network Information
# ==============================================================================

output "vpn_client_cidr" {
  description = "CIDR block for VPN clients"
  value       = var.vpn_client_cidr
}

output "vpn_server_endpoint" {
  description = "VPN server endpoint for client configurations"
  value       = "${aws_instance.vpn.public_ip}:${var.openvpn_port}"
}

# ==============================================================================
# Access Information
# ==============================================================================

output "access_method" {
  description = "Method used to access the VPN server"
  value       = "SSM Session Manager"
}

output "security_notes" {
  description = "Important security information about the VPN server"
  value = {
    ssh_access      = "DISABLED - No SSH access configured"
    access_method   = "AWS SSM Session Manager only"
    exposed_ports   = ["${var.openvpn_port}/${var.openvpn_protocol} (OpenVPN)"]
    iam_required    = "SSM permissions required for console access"
    public_ports    = "Only OpenVPN port ${var.openvpn_port} exposed to internet"
  }
}

# ==============================================================================
# Ansible Integration
# ==============================================================================

output "ansible_ssm_bucket_name" {
  description = "Name of the S3 bucket used by Ansible SSM connection plugin"
  value       = aws_s3_bucket.ansible_ssm_bucket.id
}

output "ansible_ssm_bucket_arn" {
  description = "ARN of the S3 bucket used by Ansible SSM connection plugin"
  value       = aws_s3_bucket.ansible_ssm_bucket.arn
}

# Note: DNS record outputs are available from the Route53 module
# Note: No SSH key outputs - server uses SSM Session Manager for secure access