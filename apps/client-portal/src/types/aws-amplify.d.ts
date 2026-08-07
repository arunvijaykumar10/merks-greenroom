import 'aws-amplify/auth';

declare module 'aws-amplify/auth' {
  interface AuthUserAttributes {
    'custom:role_id': number;
  }
}
