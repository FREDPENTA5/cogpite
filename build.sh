#!/usr/bin/env bash
set -e

echo "Installing dependencies..."
pip install -r requirements.txt

echo "Generating Prisma client..."
prisma generate

echo "Copying Prisma query engine binary into project root..."
python -c "
import shutil
from pathlib import Path
from prisma.client import BINARY_PATHS
from prisma.engine.utils import ensure, query_engine_name

src = ensure(BINARY_PATHS.query_engine)
dst = Path.cwd() / query_engine_name()
if src.resolve() != dst.resolve():
    shutil.copy2(src, dst)
    dst.chmod(0o755)
print(f'Copied query engine: {src} -> {dst}')
"

echo "Running database migrations..."
attempt=1
until prisma migrate deploy; do
  if [ "$attempt" -ge 3 ]; then
    echo "Database migrations failed after $attempt attempts."
    exit 1
  fi
  echo "Migration attempt $attempt failed; retrying in 5s..."
  attempt=$((attempt + 1))
  sleep 5
done

echo "Refreshing live East Africa tender feed in database..."
PYTHONPATH=. python api/scripts/seed_live_tenders.py || true

echo "Build complete!"
