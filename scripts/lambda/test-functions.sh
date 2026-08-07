#!/bin/bash

# Run tests for Lambda functions
# Usage: ./scripts/lambda/test-functions.sh [function-path]

set -e

FUNCTION_PATH=$1

if [ -n "$FUNCTION_PATH" ]; then
    # Test specific function
    if [ ! -d "$FUNCTION_PATH" ]; then
        echo "Error: Directory $FUNCTION_PATH does not exist"
        exit 1
    fi

    echo "Testing Lambda function: $FUNCTION_PATH"
    cd "$FUNCTION_PATH"

    if [ -f "package.json" ] && grep -q '"test"' package.json; then
        npm test
    elif [ -f "requirements.txt" ] && [ -d "tests" ]; then
        python -m pytest tests/ -v
    else
        echo "No tests found for $FUNCTION_PATH"
    fi

    cd - > /dev/null
else
    # Test all functions
    echo "Running tests for all Lambda functions..."

    if [ ! -d "lambdas" ]; then
        echo "Error: Directory 'lambdas' does not exist"
        exit 1
    fi
    LAMBDA_DIRS=$(find lambdas -type f \( -name "package.json" -o -name "requirements.txt" \) -exec dirname {} \; | sort -u)

    for dir in $LAMBDA_DIRS; do
        echo "Testing $dir..."
        cd "$dir"

        if [ -f "package.json" ] && grep -q '"test"' package.json; then
            npm test
        elif [ -f "requirements.txt" ] && [ -d "tests" ]; then
            python -m pytest tests/ -v
        else
            echo "  No tests found for $dir"
        fi

        cd - > /dev/null
    done

    echo "All Lambda function tests completed!"
fi