# REMOVED: null_resource "update_lambda_environment"
#
# This null resource was causing state drift by updating Lambda environment variables
# outside of Terraform's declarative management.
#
# SOLUTION:
# - Removed USER_POOL_ID environment variable from Lambda function
# - Lambda now gets user_pool_id from Cognito event data (event.userPoolId)
# - This eliminates the circular dependency and makes configuration fully declarative
#
# The pre-signup lambda function code handles this fallback:
# user_pool_id = os.environ.get("USER_POOL_ID") or event.get("userPoolId")