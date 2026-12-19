#!/usr/bin/env bash
set -euo pipefail

PORT=8085
URL="http://127.0.0.1:${PORT}/"

wait_healthy() {
  for _ in $(seq 1 30); do
    status=$(docker inspect -f '{{.State.Health.Status}}' belajar-bahasa 2>/dev/null || echo missing)
    if [ "$status" = "healthy" ]; then return 0; fi
    sleep 2
  done
  echo "healthcheck tidak healthy dalam 60 detik" >&2
  docker compose logs --tail=40
  return 1
}

case "${1:-}" in
  --pull)
    git pull --ff-only
    docker compose build --pull
    docker compose up -d
    wait_healthy
    ;;
  --status)
    docker compose ps
    curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' "$URL"
    exit 0
    ;;
  --logs)
    docker compose logs -f --tail=100
    exit 0
    ;;
  --backup)
    echo "Tidak ada data untuk di-backup: situs statis, sumber kebenaran ada di repo git."
    exit 0
    ;;
  "")
    docker compose build
    docker compose up -d
    wait_healthy
    ;;
  *)
    echo "Pakai: bash deploy.sh [--pull|--status|--logs|--backup]" >&2
    exit 1
    ;;
esac

code=$(curl -fsS -o /dev/null -w '%{http_code}' "$URL")
echo "HTTP $code dari $URL"
[ "$code" = "200" ] || { echo "cek gagal: HTTP $code" >&2; exit 1; }
