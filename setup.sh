#!/usr/bin/env bash
# `sh setup.sh` (dash di server) mengabaikan shebang dan menolak `set -o pipefail`.
# Exec ulang ke bash supaya skrip aman dipanggil lewat sh/ash/zsh mana pun.
[ -n "${BASH_VERSION:-}" ] || exec bash "$0" "$@"
set -euo pipefail

cd "$(dirname "$0")"

ENV_FILE=".env.production"

if [ ! -f "$ENV_FILE" ]; then
  echo "❌ $ENV_FILE tidak ada. Buat dulu dari .env.example." >&2
  exit 1
fi

# `docker compose` polos hanya membaca `.env`. Samakan nama defaultnya supaya
# `docker compose build|ps|logs` manual juga dapat PORT/COMPOSE_PROJECT_NAME,
# bukan image "-web:latest" dan port kosong.
[ -e .env ] || ln -s "$ENV_FILE" .env

# Compose butuh variabel ini untuk nama image/container. Shell juga perlu
# nilai yang sama supaya tidak ada nama image aneh seperti "-web:latest".
set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

# Nama project dan port tidak wajib ada di $ENV_FILE. Tanpa nilai, image jadi
# "-web:latest" dan ports kosong. Default di sini meniru konvensi compose
# (basename direktori, lowercase, hanya a-z 0-9 _ -).
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-$(basename "$PWD" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9_-')}"
PORT="${PORT:-3000}"
export COMPOSE_PROJECT_NAME PORT

echo "📦 Project: ${COMPOSE_PROJECT_NAME} · port ${PORT}"

git pull

echo "🔨 Building images..."
docker compose --env-file "$ENV_FILE" build

echo "🚀 Starting services..."
docker compose --env-file "$ENV_FILE" up -d

echo "🧹 Pruning old images and build cache..."
docker image prune -f --filter "until=24h" || true
docker builder prune -f --filter "until=48h" || true

echo "📊 Disk usage:"
docker system df

echo "✅ Deploy selesai."
