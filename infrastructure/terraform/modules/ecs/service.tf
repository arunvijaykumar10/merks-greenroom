# ==============================================================================
# ECS Task Definition
# ==============================================================================

resource "aws_ecs_task_definition" "app" {
  for_each = toset(var.apps)

  family                   = "${var.project_name}-${each.value}-${var.environment}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.cpu
  memory                   = var.memory
  execution_role_arn       = aws_iam_role.ecs_execution_role.arn
  task_role_arn            = aws_iam_role.ecs_task_role.arn

  container_definitions = jsonencode([
    merge({
      name  = "${each.value}-${var.container_name}"
      image = var.container_image

      essential = true

      portMappings = try(var.app_ports[each.value], "not_found") == null ? [] : [
        {
          containerPort = try(var.app_ports[each.value], var.container_port)
          protocol      = "tcp"
        }
      ]

      environment = [
        for key, value in var.environment_variables : {
          name  = key
          value = value
        }
      ]

      secrets = [
        for key, value in var.secrets : {
          name      = key
          valueFrom = value
        }
      ]

      /*
       * Explicitly set arrays to prevent drift. These arrays are required to ensure
       * consistent behavior across deployments, even if no values are provided.
       * Leaving these unset could result in Terraform detecting changes and attempting
       * to update the resource unnecessarily, causing configuration drift.
       */
      mountPoints    = []
      volumesFrom    = []
      systemControls = []

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.app[each.value].name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }

      # Health check - conditional based on whether ports are exposed
      healthCheck = try(var.app_ports[each.value], "not_found") == null ? {
        # For workers without ports, use a simple process check
        command = [
          "CMD-SHELL",
          "pgrep -f 'bundle|ruby|rails|sidekiq' || exit 1"
        ]
        interval    = 60
        timeout     = 10
        retries     = 3
        startPeriod = 120
        } : {
        # For services with ports, use HTTP health check
        command = [
          "CMD-SHELL",
          "curl -f http://localhost:${try(var.app_ports[each.value], var.container_port)}${var.health_check_path} || exit 1"
        ]
        interval    = 60
        timeout     = 10
        retries     = 3
        startPeriod = 120
      }
      },
      # Add command override if specified for this app type
      can(var.app_commands[each.value]) ? {
        command = var.app_commands[each.value]
      } : {}
    )
  ])

  tags = merge(var.common_tags, {
    Name    = "${var.project_name}-${each.value}-${var.environment}-task-definition"
    Type    = "ecs-task-definition"
    AppType = each.value
  })
}

# ==============================================================================
# ECS Service
# ==============================================================================

resource "aws_ecs_service" "app" {
  for_each = aws_ecs_task_definition.app

  name            = "${var.project_name}-${each.key}-${var.environment}"
  cluster         = local.cluster_id
  task_definition = each.value.arn
  desired_count   = var.desired_count
  launch_type     = "FARGATE"

  # Enable ECS Exec for debugging (when configured)
  enable_execute_command = var.enable_execute_command

  network_configuration {
    subnets = var.private_subnet_ids
    security_groups = [
      each.key == "api" ? local.api_security_group_id : aws_security_group.ecs_app.id
    ]
    assign_public_ip = false
  }

  # Load balancer configuration (conditional)
  dynamic "load_balancer" {
    for_each = can(var.target_group_arns[each.key]) ? [1] : (var.target_group_arn != null ? [1] : [])
    content {
      target_group_arn = can(var.target_group_arns[each.key]) ? var.target_group_arns[each.key] : var.target_group_arn
      container_name   = "${each.key}-${var.container_name}"
      container_port   = try(var.app_ports[each.key], var.container_port)
    }
  }

  # Auto Scaling configuration
  lifecycle {
    ignore_changes = [desired_count]
  }

  # Health check grace period
  health_check_grace_period_seconds = (can(var.target_group_arns[each.key]) || var.target_group_arn != null) ? var.health_check_grace_period_seconds : null

  tags = merge(var.common_tags, {
    Name    = "${var.project_name}-${each.key}-${var.environment}-service"
    Type    = "ecs-service"
    AppType = each.key
  })

  depends_on = [
    aws_iam_role_policy.ecs_execution_ecr_policy,
    aws_iam_role_policy.ecs_task_policy,
    aws_iam_role_policy.ecs_exec_policy
  ]
}

# ==============================================================================
# Auto Scaling Configuration
# ==============================================================================

# Auto Scaling Target
resource "aws_appautoscaling_target" "app" {
  for_each = aws_ecs_service.app

  max_capacity       = var.max_capacity
  min_capacity       = var.min_capacity
  resource_id        = "service/${split("/", local.cluster_id)[1]}/${each.value.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"

  tags = merge(var.common_tags, {
    Name    = "${var.project_name}-${each.key}-${var.environment}-autoscaling-target"
    Type    = "autoscaling-target"
    AppType = each.key
  })
}

# Auto Scaling Policy - CPU Based
resource "aws_appautoscaling_policy" "cpu" {
  for_each = aws_appautoscaling_target.app

  name               = "${var.project_name}-${each.key}-${var.environment}-cpu-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = each.value.resource_id
  scalable_dimension = each.value.scalable_dimension
  service_namespace  = each.value.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 70.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 300
  }
}

# Auto Scaling Policy - Memory Based
resource "aws_appautoscaling_policy" "memory" {
  for_each = aws_appautoscaling_target.app

  name               = "${var.project_name}-${each.key}-${var.environment}-memory-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = each.value.resource_id
  scalable_dimension = each.value.scalable_dimension
  service_namespace  = each.value.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageMemoryUtilization"
    }
    target_value       = 80.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 300
  }
}