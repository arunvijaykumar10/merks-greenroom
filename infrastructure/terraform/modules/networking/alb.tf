# ==============================================================================
# Application Load Balancer
# ==============================================================================

# ALB Security Group
resource "aws_security_group" "alb" {
  name_prefix = "${local.name_prefix}-alb-"
  vpc_id      = aws_vpc.main.id

  # HTTP
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # HTTPS
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # Allow all outbound traffic
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-alb-sg"
    Type = "alb"
  })

  lifecycle {
    create_before_destroy = true
  }
}

# Application Load Balancer
resource "aws_lb" "main" {
  count = var.enable_load_balancer ? 1 : 0

  name               = "${local.name_prefix}-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = aws_subnet.public[*].id

  enable_deletion_protection = var.enable_deletion_protection

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-alb"
    Type = "application-load-balancer"
  })
}

# Target Group for the frontend (web) application
resource "aws_lb_target_group" "frontend" {
  count = var.enable_load_balancer ? 1 : 0

  name        = "${local.name_prefix}-${var.target_group_name_suffix}-tg-v2"
  port        = var.app_port
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip"

  health_check {
    enabled             = true
    healthy_threshold   = 2
    unhealthy_threshold = 2
    timeout             = 5
    interval            = 30
    path                = var.health_check_path
    matcher             = "200"
    port                = "traffic-port"
    protocol            = "HTTP"
  }

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-${var.target_group_name_suffix}-tg-v2"
    Type = "target-group"
    AppType = "web"
  })

  lifecycle {
    create_before_destroy = true
  }

  depends_on = [aws_lb.main]
}

# Target Group for the API application
resource "aws_lb_target_group" "api" {
  count = var.enable_load_balancer ? 1 : 0

  name        = "${local.name_prefix}-api-tg-v2"
  port        = var.api_port
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip"

  health_check {
    enabled             = true
    healthy_threshold   = 2
    unhealthy_threshold = 3
    timeout             = 10
    interval            = 60
    path                = var.api_health_check_path
    matcher             = "200"
    port                = "traffic-port"
    protocol            = "HTTP"
  }

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-api-tg-v2"
    Type = "target-group"
    AppType = "api"
  })

  lifecycle {
    create_before_destroy = true
  }

  depends_on = [aws_lb.main]
}

# HTTP Listener (redirect to HTTPS if certificate is provided)
resource "aws_lb_listener" "http" {
  count = var.enable_load_balancer ? 1 : 0

  load_balancer_arn = aws_lb.main[0].arn
  port              = "80"
  protocol          = "HTTP"

  # Default action forwards to frontend (catch-all for unmatched hosts)
  default_action {
    type = "forward"
    target_group_arn = aws_lb_target_group.frontend[0].arn
  }

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-http-listener"
    Type = "lb-listener"
  })
}

# HTTP Listener Rules for host-based routing
resource "aws_lb_listener_rule" "api_routing_http" {
  count = var.enable_load_balancer ? 1 : 0

  listener_arn = aws_lb_listener.http[0].arn
  priority     = 100

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api[0].arn
  }

  condition {
    host_header {
      values = [var.api_subdomain]
    }
  }

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-api-routing-http-rule"
    Type = "lb-listener-rule"
  })
}

# HTTP Listener rule for frontend app subdomain
resource "aws_lb_listener_rule" "frontend_routing_http" {
  count = var.enable_load_balancer ? 1 : 0

  listener_arn = aws_lb_listener.http[0].arn
  priority     = 101

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.frontend[0].arn
  }

  condition {
    host_header {
      values = [var.frontend_subdomain]
    }
  }

  tags = merge(var.common_tags, {
    Name = "${local.name_prefix}-frontend-routing-http-rule"
    Type = "lb-listener-rule"
  })
}

# HTTP-only configuration - HTTPS will be added via post-deployment script
# No SSL certificate management in Terraform to avoid circular dependencies

# HTTPS Listener and rules will be created by post-deployment script
# This avoids circular dependency between networking and route53 modules