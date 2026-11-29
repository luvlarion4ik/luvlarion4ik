#!/usr/bin/env bash
# Собирает четыре сайта Devlarion под devlarion.ru и выкладывает их на сервер.
# Нужен вход на сервер по SSH-ключу (ssh-copy-id root@HOST).
# Использование: deploy/deploy.sh [HOST]
set -euo pipefail

HOST="${1:-root@13.143.207.212}"
DOMAIN="devlarion.ru"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
STUDIO_DIR="${STUDIO_DIR:-$HOME/Desktop/Work/DevLarion_Studio}"
MOTION_REPO="${MOTION_REPO:-luvlarion4ik/devlarion-motion}"
WORK="$(mktemp -d)"
OUT="$WORK/out"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$OUT"

export DEVLARION_SITE_URL="https://$DOMAIN/"
export DEVLARION_MOTION_URL="https://motion.$DOMAIN/"
export DEVLARION_STUDIO_URL="https://studio.$DOMAIN/"

echo "→ Классический сайт"
mkdir "$WORK/classic"
git -C "$REPO" archive HEAD | tar -x -C "$WORK/classic"
cp "$REPO/scripts/build.mjs" "$WORK/classic/scripts/build.mjs"
(cd "$WORK/classic" && node scripts/build.mjs >/dev/null)
cp -R "$WORK/classic/docs" "$OUT/classic"

echo "→ Motion-сайт"
gh repo clone "$MOTION_REPO" "$WORK/motion" -- -q --depth 1
(cd "$WORK/motion" && node src/build.mjs >/dev/null)
cp -R "$WORK/motion/docs" "$OUT/motion"

echo "→ Сборка и North Max"
(cd "$STUDIO_DIR" && VITE_DEVLARION_SITE_URL="https://$DOMAIN/" npx vite build --outDir "$OUT/studio" --emptyOutDir >/dev/null)
(cd "$STUDIO_DIR" && node scripts/build-north-max.mjs >/dev/null && cp -R dist-north-max "$OUT/north")

echo "→ Выкладка на $HOST"
ssh "$HOST" 'command -v nginx >/dev/null || (apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nginx rsync); mkdir -p /var/www/devlarion'
for site in classic motion studio north; do
  rsync -az --delete "$OUT/$site/" "$HOST:/var/www/devlarion/$site/"
done
scp -q "$REPO/deploy/nginx-devlarion.conf" "$HOST:/etc/nginx/sites-available/devlarion.conf"
ssh "$HOST" 'ln -sf /etc/nginx/sites-available/devlarion.conf /etc/nginx/sites-enabled/devlarion.conf && nginx -t && systemctl reload nginx'
echo "Готово."
