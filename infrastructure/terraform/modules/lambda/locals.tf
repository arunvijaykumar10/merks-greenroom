locals {
  # Flatten policy attachments for easier processing
  policy_attachments = flatten([
    for function_key, function in var.functions : [
      for policy_arn in lookup(function, "policy_attachments", []) : {
        function_key = function_key
        policy_arn   = policy_arn
      }
    ]
  ])

  # Flatten custom policies for easier processing
  custom_policies = flatten([
    for function_key, function in var.functions : [
      for policy_name, policy_document in lookup(function, "custom_policies", {}) : {
        function_key   = function_key
        policy_name    = policy_name
        policy_document = policy_document
      }
    ]
  ])

  # Flatten permissions for easier processing
  permissions = flatten([
    for function_key, function in var.functions : [
      for permission in coalesce(lookup(function, "permissions", null), []) : merge(
        permission,
        { function_key = function_key }
      )
    ]
  ])
}