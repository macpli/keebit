#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -f .env ]; then
  echo "Creating .env from .env.example..."
  cp .env.example .env
  if command -v openssl >/dev/null 2>&1; then
    RANDOM_SECRET="$(openssl rand -base64 32 | tr -d '\n')"
    sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=${RANDOM_SECRET}|" .env
  fi
fi

if [ "${1:-}" = "--reset-db" ]; then
  echo "Resetting database volume..."
  docker compose down -v
  shift
fi

echo "Building and starting Keebit stack (PostgreSQL + keebit-ai-api + Next.js web)..."
docker compose up --build "$@"
