import json
import os
from datetime import datetime

import boto3


class DateTimeEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, datetime):
            return obj.isoformat()
        return json.JSONEncoder.default(self, obj)


cognito_client = boto3.client("cognito-idp")


def handler(event, context):
    print(f"Received event: {json.dumps(event, indent=2, cls=DateTimeEncoder)}")

    try:
        user_attributes = event.get("request", {}).get("userAttributes", {})
        email = user_attributes.get("email")
        given_name = user_attributes.get("given_name")
        family_name = user_attributes.get("family_name")
        user_pool_id = os.environ.get("USER_POOL_ID") or event.get("userPoolId")

        # Validate user_pool_id is available from at least one source
        if not user_pool_id or user_pool_id.strip() == "":
            error_msg = "USER_POOL_ID not found in environment variables or event. Cannot proceed with Cognito operations."
            print(f"ERROR: {error_msg}")
            raise ValueError(error_msg)

        # Validate required attributes are present
        required_fields = {
            "email": email,
            "given_name": given_name,
            "family_name": family_name,
        }

        missing_fields = [
            field for field, value in required_fields.items() if not value or value.strip() == ""
        ]

        if missing_fields:
            error_msg = f"Missing required fields: {', '.join(missing_fields)}. All users must provide email, given name, and family name."
            print(f"ERROR: {error_msg}")
            raise ValueError(error_msg)

        print(
            f"All required fields validated. Proceeding with signup validation for email: {email}"
        )

        if not email:
            print("No email found in userAttributes. Proceeding without unconfirmed user check.")
            return event

        print(f"Checking for existing user with email: {email} in User Pool: {user_pool_id}")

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

            print(f"Found existing user: {username_to_delete} with status: {user_status}")
            print(
                f"User attributes of existing user: {json.dumps(existing_user, indent=2, cls=DateTimeEncoder)}"
            )

            if user_status == "UNCONFIRMED":
                print(f"User {username_to_delete} is UNCONFIRMED. Attempting to delete.")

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
            print(f"No existing user found with email: {email}. Proceeding with new sign-up.")

        return event

    except Exception as e:
        print(f"Error in Pre Sign-up trigger: {e}")
        return event
