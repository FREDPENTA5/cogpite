#!/usr/bin/env bash
set -e

echo "Installing dependencies..."
pip install -r requirements.txt

echo "Fetching Prisma query engine binary into project directory..."
prisma py fetch
# Render does not preserve ~/.cache between build and runtime; copy the engine into the project root
# (the first path prisma-client-py checks at runtime).
find "${HOME}/.cache/prisma-python" -maxdepth 4 -type f -name "prisma-query-engine-*" -exec cp -f {} ./ \; 2>/dev/null || true
chmod +x ./prisma-query-engine-* 2>/dev/null || true

echo "Generating Prisma client..."
prisma generate

echo "Running database migrations..."
prisma migrate deploy

echo "Build complete!"
