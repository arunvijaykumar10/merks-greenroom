#!/bin/bash

# Build shared Lambda layers
# Usage: ./scripts/lambda/package-layer.sh <layer-name>

set -e

LAYER_NAME=$1

if [ -z "$LAYER_NAME" ]; then
    echo "Usage: $0 <layer-name>"
    echo "Available layers:"
    ls -1 infrastructure/terraform/lambda-layers/ 2>/dev/null || echo "  No layers found"
    exit 1
fi

LAYER_DIR="infrastructure/terraform/lambda-layers/$LAYER_NAME"

if [ ! -d "$LAYER_DIR" ]; then
    echo "Error: Layer directory $LAYER_DIR does not exist"
    exit 1
fi

echo "Building Lambda layer: $LAYER_NAME"

cd "$LAYER_DIR"

# Create build directory
mkdir -p build/python

# Install dependencies based on requirements file
if [ -f "requirements.txt" ]; then
    echo "Installing Python dependencies..."
    pip install -r requirements.txt -t build/python/
fi

# Copy any additional files
if [ -d "src" ]; then
    echo "Copying source files..."
    cp -r src/* build/python/
fi

# Create the layer package
echo "Creating layer package..."
cd build
zip -r "../${LAYER_NAME}-layer.zip" .

cd ..
echo "✓ Layer package created: ${LAYER_NAME}-layer.zip"

# Clean up build directory
rm -rf build

cd - > /dev/null