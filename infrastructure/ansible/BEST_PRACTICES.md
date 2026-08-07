# Ansible Best Practices for Scale and Growth

A comprehensive guide for organizing Ansible infrastructure to support team growth and operational complexity.

## Table of Contents

- [Directory Structure](#directory-structure)
- [Role Design Principles](#role-design-principles)
- [Inventory Management](#inventory-management)
- [Variable Hierarchy](#variable-hierarchy)
- [Collections and Dependencies](#collections-and-dependencies)
- [Playbook Organization](#playbook-organization)
- [Testing Strategy](#testing-strategy)
- [CI/CD Integration](#cicd-integration)
- [Performance Considerations](#performance-considerations)
- [Documentation Standards](#documentation-standards)
- [Security Best Practices](#security-best-practices)

## Directory Structure

Establish a consistent project layout that scales with your organization:

```
ansible/
├── inventories/
│   ├── production/
│   │   ├── hosts.yml
│   │   └── group_vars/
│   ├── staging/
│   │   ├── hosts.yml
│   │   └── group_vars/
│   └── development/
│       ├── hosts.yml
│       └── group_vars/
├── group_vars/
│   ├── all/
│   │   ├── common.yml
│   │   └── vault.yml
│   ├── web_servers/
│   └── database_servers/
├── host_vars/
├── roles/
│   ├── nginx/
│   ├── postgresql/
│   ├── redis/
│   └── app-deploy/
├── playbooks/
│   ├── site.yml
│   ├── deploy-application.yml
│   └── maintenance/
├── collections/
│   └── requirements.yml
├── filter_plugins/
├── callback_plugins/
├── tests/
│   ├── integration/
│   └── unit/
└── ansible.cfg
```

## Role Design Principles

### Single Responsibility

Each role should handle one service or component. Avoid monolithic roles that configure entire environments.

**Good Example:**

```
roles/
├── nginx/
├── postgresql/
├── redis/
└── app-deploy/
```

**Avoid:**

```
roles/
└── webserver-stack/  # Too broad, difficult to maintain
```

### Role Structure Template

```
roles/nginx/
├── tasks/
│   ├── main.yml
│   ├── install.yml
│   ├── configure.yml
│   └── service.yml
├── handlers/
│   └── main.yml
├── templates/
│   ├── nginx.conf.j2
│   └── site.conf.j2
├── files/
├── vars/
│   └── main.yml
├── defaults/
│   └── main.yml
├── meta/
│   └── main.yml
├── tests/
│   ├── inventory
│   └── test.yml
└── README.md
```

### Parameterization

Make roles flexible through variables, not multiple similar roles:

```yaml
# roles/nginx/defaults/main.yml
nginx_worker_processes: auto
nginx_worker_connections: 1024
nginx_keepalive_timeout: 65
nginx_client_max_body_size: 1m

nginx_sites: []
nginx_remove_default_site: true
nginx_ssl_protocols: "TLSv1.2 TLSv1.3"
```

## Inventory Management

### Dynamic Inventories

Use dynamic inventories for cloud environments. Static files become maintenance nightmares at scale.

```python
#!/usr/bin/env python3
# inventories/aws_ec2.py
import json
import boto3
from botocore.exceptions import ClientError

def get_aws_inventory():
    """Generate dynamic inventory from AWS EC2 instances."""
    try:
        ec2 = boto3.client('ec2')
        instances = ec2.describe_instances(
            Filters=[{'Name': 'instance-state-name', 'Values': ['running']}]
        )

        inventory = {
            '_meta': {'hostvars': {}},
            'all': {'children': ['ungrouped']}
        }

        for reservation in instances['Reservations']:
            for instance in reservation['Instances']:
                private_ip = instance.get('PrivateIpAddress')
                if not private_ip:
                    continue

                # Extract tags
                tags = {tag['Key']: tag['Value'] for tag in instance.get('Tags', [])}

                # Group by environment
                env = tags.get('Environment', 'unknown')
                role = tags.get('Role', 'ungrouped')

                # Create groups
                for group in [env, role, f"{env}_{role}"]:
                    if group not in inventory:
                        inventory[group] = {'hosts': []}
                    inventory[group]['hosts'].append(private_ip)

                # Add host variables
                inventory['_meta']['hostvars'][private_ip] = {
                    'ec2_instance_id': instance['InstanceId'],
                    'ec2_instance_type': instance['InstanceType'],
                    'ec2_tags': tags,
                    'ansible_host': private_ip
                }

        return inventory

    except ClientError as e:
        return {'error': str(e)}

if __name__ == '__main__':
    print(json.dumps(get_aws_inventory(), indent=2))
```

### Environment-Specific Inventories

Structure inventories by environment to prevent cross-environment accidents:

```yaml
# inventories/production/hosts.yml
all:
  children:
    web_servers:
      hosts:
        web01.prod.company.com:
        web02.prod.company.com:
    database_servers:
      hosts:
        db01.prod.company.com:
          postgresql_role: primary
        db02.prod.company.com:
          postgresql_role: replica
```

## Variable Hierarchy

Structure variables by precedence and scope. Ansible's variable precedence (highest to lowest):

1. Extra vars (`-e` on command line)
2. Task vars
3. Block vars
4. Role and include vars
5. Play vars
6. Host vars
7. Group vars
8. Role defaults

### Recommended Structure

```
group_vars/
├── all/
│   ├── common.yml          # Global settings
│   ├── vault.yml           # Encrypted secrets
│   └── packages.yml        # Common packages
├── web_servers/
│   ├── main.yml           # Web server specific vars
│   └── vault.yml          # Web server secrets
└── database_servers/
    ├── main.yml
    └── vault.yml
```

### Variable Naming Convention

Use descriptive, namespaced variable names:

```yaml
# Good
nginx_worker_processes: 4
postgresql_max_connections: 100
app_deploy_version: "1.2.3"

# Avoid
workers: 4              # Too generic
max_conn: 100          # Unclear context
version: "1.2.3"       # Could conflict
```

## Collections and Dependencies

### Using Ansible Collections

Create a requirements file for reproducible environments:

```yaml
# collections/requirements.yml
collections:
  - name: community.general
    version: ">=3.0.0"
  - name: ansible.posix
    version: ">=1.0.0"
  - name: amazon.aws
    version: ">=2.0.0"
  - name: company.internal
    source: https://git.company.com/ansible/collections
    version: ">=1.5.0"

roles:
  - name: geerlingguy.nginx
    version: "2.8.0"
  - name: geerlingguy.postgresql
    version: "3.2.0"
```

Install collections in your automation:

```bash
# Install collections
ansible-galaxy collection install -r collections/requirements.yml

# Install roles
ansible-galaxy role install -r collections/requirements.yml
```

### Custom Collections

For organization-specific content, create custom collections:

```
collections/
└── ansible_collections/
    └── company/
        └── infrastructure/
            ├── galaxy.yml
            ├── plugins/
            ├── roles/
            └── playbooks/
```

## Playbook Organization

### Structure by Function

Organize playbooks by what they do, not what infrastructure they target:

```
playbooks/
├── site.yml                    # Master playbook
├── deploy-application.yml      # Application deployment
├── update-security.yml         # Security patches
├── backup-databases.yml        # Backup operations
├── scale-web-tier.yml         # Scaling operations
├── incident-response/
│   ├── restart-services.yml
│   └── emergency-maintenance.yml
└── maintenance/
    ├── certificate-renewal.yml
    └── log-rotation.yml
```

### Master Playbook Pattern

```yaml
# site.yml - Master playbook that orchestrates everything
---
- name: Configure common settings
  import_playbook: common-setup.yml

- name: Configure database servers
  import_playbook: database-servers.yml

- name: Configure web servers
  import_playbook: web-servers.yml

- name: Deploy applications
  import_playbook: deploy-application.yml
```

### Playbook Best Practices

```yaml
# deploy-application.yml
---
- name: Deploy application to web servers
  hosts: web_servers
  become: true
  serial: "30%"  # Rolling deployment
  max_fail_percentage: 10

  pre_tasks:
    - name: Check if maintenance mode exists
      stat:
        path: /var/www/maintenance.html
      register: maintenance_mode

    - name: Fail if in maintenance mode
      fail:
        msg: "Server is in maintenance mode"
      when: maintenance_mode.stat.exists

  roles:
    - role: app-deploy
      app_version: "{{ deploy_version | default('latest') }}"

  post_tasks:
    - name: Verify application is responding
      uri:
        url: "http://{{ ansible_default_ipv4.address }}/health"
        method: GET
        status_code: 200
      retries: 3
      delay: 5
```

## Testing Strategy

### Multi-Level Testing Approach

1. **Syntax Testing**: `ansible-playbook --syntax-check`
2. **Role Testing**: Molecule for isolated role testing
3. **Integration Testing**: Full playbook testing in test environments
4. **Smoke Testing**: Post-deployment verification

### Molecule Configuration

```yaml
# molecule/default/molecule.yml
dependency:
  name: galaxy
driver:
  name: docker
platforms:
  - name: ubuntu20
    image: ubuntu:20.04
    pre_build_image: true
    privileged: true
    command: /lib/systemd/systemd
    volumes:
      - /sys/fs/cgroup:/sys/fs/cgroup:ro
  - name: centos8
    image: centos:8
    pre_build_image: true
    privileged: true
    command: /usr/sbin/init
    volumes:
      - /sys/fs/cgroup:/sys/fs/cgroup:ro
provisioner:
  name: ansible
  config_options:
    defaults:
      callback_whitelist: timer,profile_tasks
verifier:
  name: testinfra
```

### TestInfra Integration Tests

```python
# molecule/default/tests/test_nginx.py
import os
import testinfra.utils.ansible_runner

testinfra_hosts = testinfra.utils.ansible_runner.AnsibleRunner(
    os.environ['MOLECULE_INVENTORY_FILE']
).get_hosts('all')

def test_nginx_installed(host):
    nginx = host.package("nginx")
    assert nginx.is_installed

def test_nginx_running(host):
    nginx = host.service("nginx")
    assert nginx.is_running
    assert nginx.is_enabled

def test_nginx_config_valid(host):
    cmd = host.run("nginx -t")
    assert cmd.rc == 0

def test_nginx_listening(host):
    assert host.socket("tcp://0.0.0.0:80").is_listening
```

## CI/CD Integration

### GitLab CI Example

```yaml
# .gitlab-ci.yml
stages:
  - validate
  - test
  - deploy

variables:
  ANSIBLE_CONFIG: "ansible.cfg"
  ANSIBLE_FORCE_COLOR: "true"

.ansible_base: &ansible_base
  image: ansible/ansible-runner:latest
  before_script:
    - ansible-galaxy collection install -r collections/requirements.yml
    - ansible-galaxy role install -r collections/requirements.yml

syntax_check:
  <<: *ansible_base
  stage: validate
  script:
    - ansible-playbook --syntax-check site.yml
  only:
    - merge_requests
    - main

ansible_lint:
  <<: *ansible_base
  stage: validate
  script:
    - ansible-lint playbooks/
  only:
    - merge_requests
    - main

molecule_test:
  <<: *ansible_base
  stage: test
  script:
    - cd roles/nginx && molecule test
  only:
    - merge_requests
    - main

deploy_staging:
  <<: *ansible_base
  stage: deploy
  script:
    - ansible-playbook -i inventories/staging site.yml
  environment:
    name: staging
  only:
    - main

deploy_production:
  <<: *ansible_base
  stage: deploy
  script:
    - ansible-playbook -i inventories/production site.yml
  environment:
    name: production
  when: manual
  only:
    - main
```

### GitHub Actions Example

```yaml
# .github/workflows/ansible.yml
name: Ansible CI/CD

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.9'

      - name: Install dependencies
        run: |
          pip install ansible ansible-lint molecule[docker]
          ansible-galaxy collection install -r collections/requirements.yml

      - name: Run ansible-lint
        run: ansible-lint playbooks/

      - name: Syntax check
        run: ansible-playbook --syntax-check site.yml

  test:
    needs: validate
    runs-on: ubuntu-latest
    strategy:
      matrix:
        role: [nginx, postgresql, redis]
    steps:
      - uses: actions/checkout@v3

      - name: Test role with Molecule
        run: |
          cd roles/${{ matrix.role }}
          molecule test
```

## Performance Considerations

### Ansible Configuration Optimization

```ini
# ansible.cfg
[defaults]
# Increase parallelism
forks = 50
host_key_checking = False

# Use faster strategy
strategy = mitogen_linear

# Enable fact caching
fact_caching = redis
fact_caching_connection = localhost:6379:0
fact_caching_timeout = 3600

# Reduce SSH overhead
ssh_args = -o ControlMaster=auto -o ControlPersist=60s
pipelining = True

# Faster gathering
gather_subset = !all,!any,network,hardware,virtual

[ssh_connection]
# SSH multiplexing
ssh_args = -o ControlMaster=auto -o ControlPersist=60s -o UserKnownHostsFile=/dev/null
pipelining = True
control_path = /tmp/ansible-ssh-%%h-%%p-%%r
```

### Optimizing Playbooks

```yaml
# Use blocks for error handling and efficiency
- name: Configure web servers
  block:
    - name: Install packages
      package:
        name: "{{ item }}"
        state: present
      loop: "{{ web_packages }}"

    - name: Configure services
      template:
        src: "{{ item.src }}"
        dest: "{{ item.dest }}"
      loop: "{{ web_configs }}"
      notify: restart services

  rescue:
    - name: Log failure
      debug:
        msg: "Web server configuration failed"

    - name: Send notification
      mail:
        to: ops-team@company.com
        subject: "Ansible deployment failed"
        body: "Web server configuration failed on {{ inventory_hostname }}"

# Use changed_when and failed_when for better control
- name: Check service status
  command: systemctl is-active nginx
  register: nginx_status
  changed_when: false
  failed_when: nginx_status.rc not in [0, 3]
```

## Documentation Standards

### Role Documentation Template

```markdown
# Nginx Role

## Description
Installs and configures Nginx web server with SSL support and custom site configurations.

## Requirements
- Ubuntu 18.04+ or CentOS 7+
- Python 3.6+
- Ansible 2.9+

## Role Variables

### Required Variables
- `nginx_sites`: List of site configurations (required)

### Optional Variables
| Variable | Default | Description |
|----------|---------|-------------|
| `nginx_worker_processes` | `auto` | Number of worker processes |
| `nginx_worker_connections` | `1024` | Max connections per worker |
| `nginx_keepalive_timeout` | `65` | Keep-alive timeout in seconds |
| `nginx_client_max_body_size` | `1m` | Maximum request body size |

### SSL Configuration
| Variable | Default | Description |
|----------|---------|-------------|
| `nginx_ssl_protocols` | `TLSv1.2 TLSv1.3` | Supported SSL protocols |
| `nginx_ssl_ciphers` | `ECDHE-RSA-AES128...` | SSL cipher suite |

## Dependencies
- `geerlingguy.firewall` (optional)

## Example Playbook

```yaml
- hosts: web_servers
  become: true
  roles:
    - role: nginx
      nginx_sites:
        - name: myapp
          server_name: myapp.com
          document_root: /var/www/myapp
          ssl_enabled: true
          ssl_certificate: /etc/ssl/certs/myapp.crt
          ssl_certificate_key: /etc/ssl/private/myapp.key
```

## Testing

Run molecule tests:

```bash
cd roles/nginx
molecule test
```

## License

MIT

## Author Information

DevOps Team <devops@company.com>

```

### Playbook Documentation

Include clear documentation in playbook headers:

```yaml
---
# Playbook: deploy-application.yml
# Purpose: Deploy application with zero-downtime rolling updates
# Requirements:
#   - Application version specified via -e deploy_version=x.y.z
#   - Load balancer configured for health checks
# Usage: ansible-playbook -i inventories/production deploy-application.yml -e deploy_version=1.2.3
# Author: DevOps Team
# Last Updated: 2024-01-15

- name: Deploy application to web servers
  hosts: web_servers
  # ... rest of playbook
```

## Terraform Integration

When working in environments where Terraform handles infrastructure provisioning and Ansible manages configuration, establishing clear boundaries and handoff mechanisms is crucial for maintainable operations.

### Division of Responsibilities

**Terraform Manages:**

- Infrastructure provisioning (EC2 instances, VPCs, security groups)
- Cloud resources and networking
- Initial server bootstrapping
- DNS records and load balancers
- IAM roles and policies

**Ansible Manages:**

- Operating system configuration
- Application deployment
- Service configuration
- Ongoing maintenance tasks
- Configuration drift remediation

### Minimal User Data Approach

Keep Terraform user data scripts minimal to avoid configuration drift and maintain clear separation:

```bash
#!/bin/bash
# Minimal user data script for Ubuntu instances

# Update system
apt-get update
apt-get upgrade -y

# Install Python for Ansible
apt-get install -y python3 python3-pip

# Create ansible user
useradd -m -s /bin/bash ansible
usermod -aG sudo ansible

# Configure SSH key for ansible user
mkdir -p /home/ansible/.ssh
echo "ssh-rsa AAAAB3NzaC1yc2EAAAADAQAB... ansible@company.com" > /home/ansible/.ssh/authorized_keys
chown -R ansible:ansible /home/ansible/.ssh
chmod 700 /home/ansible/.ssh
chmod 600 /home/ansible/.ssh/authorized_keys

# Configure passwordless sudo for ansible user
echo "ansible ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/ansible

# Signal completion (for Terraform provisioner)
touch /tmp/user-data-complete
```

### Terraform Configuration for Ansible Integration

```hcl
# terraform/instances.tf
resource "aws_instance" "web_server" {
  count                  = var.web_server_count
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = var.instance_type
  subnet_id              = aws_subnet.private[count.index % length(aws_subnet.private)].id
  vpc_security_group_ids = [aws_security_group.web_servers.id]
  key_name              = aws_key_pair.ansible.key_name

  user_data = file("${path.module}/user-data/web-server.sh")

  tags = {
    Name        = "web-server-${count.index + 1}"
    Environment = var.environment
    Role        = "web_server"
    Team        = "devops"
    ManagedBy   = "terraform"
    AnsibleGroup = "web_servers"
  }

  # Wait for user data completion before considering instance ready
  provisioner "remote-exec" {
    inline = [
      "while [ ! -f /tmp/user-data-complete ]; do sleep 5; done"
    ]

    connection {
      type        = "ssh"
      user        = "ubuntu"
      private_key = file(var.private_key_path)
      host        = self.private_ip
    }
  }
}

# Output for Ansible inventory
resource "local_file" "ansible_inventory" {
  content = templatefile("${path.module}/templates/inventory.tpl", {
    web_servers = aws_instance.web_server[*]
    db_servers  = aws_instance.database[*]
    environment = var.environment
  })
  filename = "../ansible/inventories/${var.environment}/hosts.yml"
}

# Trigger Ansible after infrastructure is ready
resource "null_resource" "ansible_provisioning" {
  depends_on = [
    aws_instance.web_server,
    aws_instance.database,
    local_file.ansible_inventory
  ]

  triggers = {
    instance_ids = join(",", aws_instance.web_server[*].id)
  }

  provisioner "local-exec" {
    command = <<-EOT
      cd ../ansible
      ansible-playbook -i inventories/${var.environment}/hosts.yml \
        --limit ${var.environment} \
        playbooks/initial-setup.yml
    EOT
  }
}
```

### Dynamic Inventory Template

```yaml
# terraform/templates/inventory.tpl
all:
  children:
    ${environment}:
      children:
        web_servers:
          hosts:
%{ for server in web_servers ~}
            ${server.private_ip}:
              ansible_host: ${server.private_ip}
              ec2_instance_id: ${server.id}
              ec2_instance_type: ${server.instance_type}
              ec2_availability_zone: ${server.availability_zone}
              ansible_user: ansible
%{ endfor ~}
        database_servers:
          hosts:
%{ for server in db_servers ~}
            ${server.private_ip}:
              ansible_host: ${server.private_ip}
              ec2_instance_id: ${server.id}
              ec2_instance_type: ${server.instance_type}
              ec2_availability_zone: ${server.availability_zone}
              ansible_user: ansible
%{ endfor ~}
```

### State Coordination

Use Terraform remote state for Ansible to access infrastructure information:

```python
#!/usr/bin/env python3
# scripts/terraform_inventory.py
import json
import subprocess
import sys

def get_terraform_state():
    """Extract inventory from Terraform state."""
    try:
        # Get Terraform output
        result = subprocess.run(
            ['terraform', 'output', '-json'],
            cwd='../terraform',
            capture_output=True,
            text=True,
            check=True
        )

        tf_output = json.loads(result.stdout)

        inventory = {
            '_meta': {'hostvars': {}},
            'all': {'children': ['terraform_managed']}
        }

        # Process web servers
        if 'web_server_ips' in tf_output:
            web_ips = tf_output['web_server_ips']['value']
            inventory['web_servers'] = {'hosts': web_ips}

            for ip in web_ips:
                inventory['_meta']['hostvars'][ip] = {
                    'ansible_user': 'ansible',
                    'ansible_ssh_common_args': '-o StrictHostKeyChecking=no'
                }

        # Process database servers
        if 'db_server_ips' in tf_output:
            db_ips = tf_output['db_server_ips']['value']
            inventory['database_servers'] = {'hosts': db_ips}

            for ip in db_ips:
                inventory['_meta']['hostvars'][ip] = {
                    'ansible_user': 'ansible',
                    'ansible_ssh_common_args': '-o StrictHostKeyChecking=no'
                }

        return inventory

    except subprocess.CalledProcessError as e:
        print(f"Error getting Terraform state: {e}", file=sys.stderr)
        return {}
    except json.JSONDecodeError as e:
        print(f"Error parsing Terraform output: {e}", file=sys.stderr)
        return {}

if __name__ == '__main__':
    print(json.dumps(get_terraform_state(), indent=2))
```

### Initial Setup Playbook

Create a specific playbook for newly provisioned infrastructure:

```yaml
# playbooks/initial-setup.yml
---
- name: Initial setup for newly provisioned servers
  hosts: all
  become: true
  gather_facts: true

  pre_tasks:
    - name: Wait for system to be ready
      wait_for_connection:
        timeout: 300
        delay: 5

    - name: Update package cache
      apt:
        update_cache: true
        cache_valid_time: 3600

    - name: Install essential packages
      apt:
        name:
          - htop
          - vim
          - curl
          - wget
          - unzip
          - software-properties-common
        state: present

  tasks:
    - name: Configure timezone
      timezone:
        name: "{{ server_timezone | default('UTC') }}"

    - name: Configure NTP
      systemd:
        name: systemd-timesyncd
        enabled: true
        state: started

    - name: Set hostname
      hostname:
        name: "{{ inventory_hostname_short }}"

    - name: Update /etc/hosts
      lineinfile:
        path: /etc/hosts
        line: "{{ ansible_default_ipv4.address }} {{ inventory_hostname_short }}"
        state: present

    - name: Configure SSH hardening
      lineinfile:
        path: /etc/ssh/sshd_config
        line: "{{ item }}"
        state: present
      loop:
        - "PermitRootLogin no"
        - "PasswordAuthentication no"
        - "PubkeyAuthentication yes"
      notify: restart ssh

    - name: Install CloudWatch agent (if AWS)
      when: ansible_system_vendor == "Amazon EC2"
      block:
        - name: Download CloudWatch agent
          get_url:
            url: "https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb"
            dest: "/tmp/amazon-cloudwatch-agent.deb"

        - name: Install CloudWatch agent
          apt:
            deb: "/tmp/amazon-cloudwatch-agent.deb"
            state: present

  handlers:
    - name: restart ssh
      systemd:
        name: sshd
        state: restarted
```

### Workflow Integration

Coordinate Terraform and Ansible workflows using a wrapper script:

```python
#!/usr/bin/env python3
# scripts/deploy.py
import subprocess
import sys
import argparse
import json
import time

def run_terraform(action, environment, auto_approve=False):
    """Run Terraform with specified action."""
    tf_dir = "terraform"

    cmd = ["terraform", action]
    if action in ["plan", "apply", "destroy"]:
        cmd.extend(["-var-file", f"environments/{environment}.tfvars"])

    if auto_approve and action in ["apply", "destroy"]:
        cmd.append("-auto-approve")

    print(f"Running: {' '.join(cmd)}")
    result = subprocess.run(cmd, cwd=tf_dir)
    return result.returncode == 0

def run_ansible(playbook, environment, tags=None, limit=None):
    """Run Ansible playbook."""
    ansible_dir = "ansible"

    cmd = [
        "ansible-playbook",
        "-i", f"inventories/{environment}/hosts.yml",
        f"playbooks/{playbook}"
    ]

    if tags:
        cmd.extend(["--tags", tags])

    if limit:
        cmd.extend(["--limit", limit])

    print(f"Running: {' '.join(cmd)}")
    result = subprocess.run(cmd, cwd=ansible_dir)
    return result.returncode == 0

def deploy_infrastructure(environment, auto_approve=False):
    """Deploy complete infrastructure stack."""

    # 1. Plan Terraform changes
    print("=== Planning Terraform changes ===")
    if not run_terraform("plan", environment):
        print("Terraform plan failed")
        return False

    # 2. Apply Terraform changes
    print("=== Applying Terraform changes ===")
    if not run_terraform("apply", environment, auto_approve):
        print("Terraform apply failed")
        return False

    # 3. Wait for instances to be ready
    print("=== Waiting for instances to be ready ===")
    time.sleep(30)  # Give instances time to boot

    # 4. Run initial Ansible setup
    print("=== Running initial Ansible setup ===")
    if not run_ansible("initial-setup.yml", environment):
        print("Initial Ansible setup failed")
        return False

    # 5. Run full configuration
    print("=== Running full Ansible configuration ===")
    if not run_ansible("site.yml", environment):
        print("Ansible configuration failed")
        return False

    print("=== Deployment completed successfully ===")
    return True

def main():
    parser = argparse.ArgumentParser(description="Deploy infrastructure with Terraform and Ansible")
    parser.add_argument("environment", help="Environment to deploy (dev, staging, prod)")
    parser.add_argument("--auto-approve", action="store_true", help="Auto-approve Terraform changes")
    parser.add_argument("--terraform-only", action="store_true", help="Run only Terraform")
    parser.add_argument("--ansible-only", action="store_true", help="Run only Ansible")

    args = parser.parse_args()

    if args.terraform_only:
        success = run_terraform("apply", args.environment, args.auto_approve)
    elif args.ansible_only:
        success = run_ansible("site.yml", args.environment)
    else:
        success = deploy_infrastructure(args.environment, args.auto_approve)

    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()
```

### Best Practices for Terraform-Ansible Integration

**State Management:**

- Use Terraform for all infrastructure state
- Avoid creating cloud resources in Ansible
- Use Ansible's cloud modules only for configuration, not provisioning

**Tagging Strategy:**

```hcl
# Consistent tagging for all resources
locals {
  common_tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
    Team        = var.team
    Project     = var.project
    CostCenter  = var.cost_center
  }
}

resource "aws_instance" "web" {
  # ... other configuration

  tags = merge(local.common_tags, {
    Name = "web-server-${count.index + 1}"
    Role = "web_server"
    AnsibleGroup = "web_servers"
  })
}
```

**Error Handling:**

- Implement proper rollback mechanisms
- Use Terraform provisioner failure handling
- Validate Ansible connectivity before proceeding

**Security Considerations:**

- Store Terraform state in encrypted remote backends
- Use IAM roles for EC2 instances instead of access keys
- Implement least-privilege access for both tools

This integration pattern provides clear separation of concerns while maintaining operational efficiency and avoiding configuration conflicts between infrastructure provisioning and configuration management.

## Security Best Practices

### Vault Management

```bash
# Create encrypted files
ansible-vault create group_vars/all/vault.yml

# Edit encrypted files
ansible-vault edit group_vars/all/vault.yml

# Use vault password file
echo "vault_password" > .vault_pass
chmod 600 .vault_pass
```

### Variable Security

```yaml
# group_vars/all/vault.yml (encrypted)
vault_database_password: "super_secret_password"
vault_api_key: "secret_api_key"

# group_vars/all/common.yml (plain text)
database_password: "{{ vault_database_password }}"
api_key: "{{ vault_api_key }}"
```

### Secure Connections

```yaml
# Use become with specific privileges
- name: Restart service
  systemd:
    name: nginx
    state: restarted
  become: true
  become_user: root
  become_method: sudo

# Limit privilege escalation
- name: Create application user
  user:
    name: appuser
    shell: /bin/bash
    create_home: true
  become: true
  become_user: root
```

## Conclusion

Following these practices will help you build maintainable, scalable Ansible infrastructure that grows with your organization. Remember to:

- Start simple and add complexity as needed
- Maintain consistent naming conventions
- Document everything
- Test thoroughly
- Treat infrastructure as code
- Review and refactor regularly

For additional resources, consult the [Ansible Best Practices Guide](https://docs.ansible.com/ansible/latest/user_guide/playbooks_best_practices.html) and consider adopting tools like AWX/Tower for enterprise environments.
