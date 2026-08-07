import json
import os
import boto3
from datetime import datetime


class DateTimeEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, datetime):
            return obj.isoformat()
        return json.JSONEncoder.default(self, obj)


cognito_client = boto3.client("cognito-idp")


def lambda_handler(event, context):
    print(f"Received event: {json.dumps(event, indent=2, cls=DateTimeEncoder)}")

    try:
        user_attributes = event.get("request", {}).get("userAttributes", {})
        email = user_attributes.get("email")
        user_pool_id = event.get("userPoolId")

        if not email:
            print(
                "No email found in userAttributes. Proceeding without unconfirmed user check."
            )
            return event

        print(
            f"Checking for existing user with email: {email} in User Pool: {user_pool_id}"
        )

        list_users_params = {
            "UserPoolId": user_pool_id,
            "Filter": f'email = "{email}"',  # Filter users by email
            "Limit": 1,  # We only need to find one if it exists
        }

        list_users_result = cognito_client.list_users(**list_users_params)
        users = list_users_result.get("Users", [])

        print(f"List Users Result: {json.dumps(users, indent=2, cls=DateTimeEncoder)}")

        if users:
            existing_user = users[0]
            username_to_delete = existing_user.get("Username")
            user_status = existing_user.get("UserStatus")

            print(
                f"Found existing user: {username_to_delete} with status: {user_status}"
            )
            print(
                f"User attributes of existing user: {json.dumps(existing_user, indent=2, cls=DateTimeEncoder)}"
            )

            if user_status == "UNCONFIRMED":
                print(
                    f"User {username_to_delete} is UNCONFIRMED. Attempting to delete."
                )

                delete_user_params = {
                    "UserPoolId": user_pool_id,
                    "Username": username_to_delete,
                }

                print(
                    f"Calling admin_delete_user with params: {json.dumps(delete_user_params, indent=2, cls=DateTimeEncoder)}"
                )
                cognito_client.admin_delete_user(**delete_user_params)
                print(f"Successfully deleted unconfirmed user: {username_to_delete}")
            else:
                print(
                    f"User {username_to_delete} exists and is NOT UNCONFIRMED (current status: {user_status}). Allowing Cognito to handle the 'UserAlreadyExistsException'."
                )
        else:
            print(
                f"No existing user found with email: {email}. Proceeding with new sign-up."
            )

        return event

    except Exception as e:
        print(f"Error in Pre Sign-up trigger: {e}")
        return event
