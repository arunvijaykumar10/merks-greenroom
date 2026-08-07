#!/bin/bash

# Deploy individual Lambda function
# Usage: ./scripts/lambda/deploy-function.sh <function-path>

set -e

FUNCTION_PATH=$1

if [ -z "$FUNCTION_PATH" ]; then
    echo "Usage: $0 <function-path>"
    echo "Example: $0 lambdas/auth/pre-signup"
    exit 1
fi

if [ ! -d "$FUNCTION_PATH" ]; then
    echo "Error: Directory $FUNCTION_PATH does not exist"
    exit 1
fi

echo "Deploying Lambda function: $FUNCTION_PATH"

cd "$FUNCTION_PATH"

# Determine function name from path
FUNCTION_NAME=$(echo "$FUNCTION_PATH" | sed 's|lambdas/||' | sed 's|/|-|g')

echo "Function name: $FUNCTION_NAME"

# Build the function if build script exists
if [ -f "package.json" ] && grep -q '"build"' package.json; then
    echo "Building function..."
    npm run build
elif [ -f "requirements.txt" ]; then
    echo "Building Python function..."
    rm -rf ./dist
    mkdir -p ./dist
    pip install -r requirements.txt -t ./dist --upgrade --quiet
    cp src/index.py ./dist/
fi

# Package the function
if [ -f "package.json" ] && grep -q '"package"' package.json; then
    echo "Packaging function..."
    npm run package
elif [ -d "dist" ]; then
    echo "Creating deployment package..."
    cd dist
    zip -r ../function.zip .
    cd ..
fi

# Deploy using AWS CLI
if [ -f "function.zip" ]; then
    echo "Deploying to AWS Lambda..."
    aws lambda update-function-code \
        --function-name "$FUNCTION_NAME" \
        --zip-file fileb://function.zip

    echo "✓ Successfully deployed $FUNCTION_NAME"
else
    echo "Error: No deployment package found"
    exit 1
fi

cd - > /dev/null