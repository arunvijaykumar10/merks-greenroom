#!/bin/bash
echo "Starting Greenroom Client Portal on localhost:5173..."
export VITE_PORT=5173
export CHOKIDAR_USEPOLLING=true
pnpm dev --port 5173 --host localhost