#!/usr/bin/env bash
set -euo pipefail

echo "Running app migrations..."
docker compose run --rm app npm run migrate

echo "Bootstrap complete."
