#!/bin/bash

# Build and package all Lambda functions
# Usage: ./scripts/lambda/build-all.sh

set -e

echo "Building and packaging all Lambda functions..."

# Store project root directory
PROJECT_ROOT=$(pwd)

# Create central build directory
BUILD_DIR="lambdas/build"
mkdir -p "$BUILD_DIR"

# Check if the 'lambdas' directory exists
if [ ! -d "lambdas" ]; then
    echo "Error: 'lambdas' directory does not exist. Please ensure the directory is present."
    exit 1
fi
# Find all lambda directories containing package.json or requirements.txt
LAMBDA_DIRS=$(find lambdas -type f \( -name "package.json" -o -name "requirements.txt" \) -exec dirname {} \; | sort -u)

for dir in $LAMBDA_DIRS; do
    echo "Building Lambda function in $dir..."

    cd "$dir"

    # Build based on the type of function
    if [ -f "package.json" ]; then
        echo "  Installing Node.js dependencies..."
        npm install
        if [ -f "package.json" ] && grep -q '"build"' package.json; then
            echo "  Running build script..."
            npm run build
        fi
    elif [ -f "requirements.txt" ]; then
        echo "  Cleaning previous build..."
        rm -rf ./dist
        mkdir -p ./dist
        echo "  Installing Python dependencies..."
        pip install -r requirements.txt -t ./dist --upgrade --quiet
        if [ -f "src/index.py" ]; then
            echo "  Copying Python source files..."
            cp src/index.py ./dist/
        fi
    fi

        # Package the function
    if [ -d "dist" ]; then
        echo "  Packaging function..."

                # Generate zip filename from path (e.g., lambdas/auth/pre-signup -> fn-auth-pre-signup.zip)
        ZIP_NAME=$(echo "$dir" | sed 's|lambdas/||' | sed 's|/|-|g')
        ZIP_FILE="$PROJECT_ROOT/$BUILD_DIR/fn-${ZIP_NAME}.zip"

        cd dist
        zip -r "$ZIP_FILE" . > /dev/null
        cd ..

        echo "  ✓ Packaged as fn-${ZIP_NAME}.zip"
    fi

    cd - > /dev/null
    echo "  ✓ Build and package complete for $dir"
done

echo ""
echo "All Lambda functions built and packaged successfully!"
echo "Packaged functions available in: $BUILD_DIR/"
ls -la "$PROJECT_ROOT/$BUILD_DIR/"