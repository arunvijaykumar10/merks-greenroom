#!/bin/sh

# Generate config.js with actual environment variable values
cat > /usr/src/app/dist/config.js << EOF
window.__APP_CONFIG__ = {
  NODE_ENV : "${NODE_ENV}",
  VITE_API_HOST: "${VITE_API_HOST:-}",
  VITE_ASSETS_DIR: "${VITE_ASSETS_DIR:-}",
  VITE_PORT: "${VITE_PORT:-3000}",
  VITE_AUTH_METHOD: "${VITE_AUTH_METHOD:-amplify}",
  VITE_AWS_AMPLIFY_USER_POOL_ID: "${COGNITO_USER_POOL_ID:-}",
  VITE_AWS_AMPLIFY_USER_POOL_WEB_CLIENT_ID: "${COGNITO_USER_POOL_WEB_CLIENT_ID:-}",
  VITE_AWS_AMPLIFY_REGION: "${AWS_REGION:-}",
  VITE_WEBSOCKET_URL: "${VITE_WEBSOCKET_URL:-}",
  VITE_RADAR_API_KEY: "${VITE_RADAR_API_KEY:-}",
  VITE_RADAR_API_BASE_URL: "${VITE_RADAR_API_BASE_URL:-}"
};
EOF

# Start the application
exec "$@"
