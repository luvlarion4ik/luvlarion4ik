#!/usr/bin/env bash
# Подключает devlarion.com (английская версия), редиректы /ru/ на devlarion.ru и службу заказов.
# Перед запуском: A-записи devlarion.com и www.devlarion.com → IP сервера, setup-admin.sh уже выполнен.
# Использование: deploy/setup-com.sh [HOST]
set -euo pipefail
HOST="${1:-root@13.143.207.212}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
O="-o ControlMaster=auto -o ControlPath=/tmp/dlssh-%C -o ControlPersist=120"
ssh() { command ssh $O "$@"; }
scp() { command scp $O "$@"; }

scp -q "$REPO/deploy/nginx-devlarion-com.conf" "$HOST:/etc/nginx/sites-available/devlarion-com.conf"
scp -q "$REPO/deploy/nginx-devlarion-ru-redirects.conf" "$HOST:/etc/nginx/snippets/devlarion-ru-redirects.conf"
scp -q "$REPO/deploy/nginx-devlarion-orders.conf" "$HOST:/etc/nginx/snippets/devlarion-orders.conf"
scp -q "$REPO/deploy/nginx-devlarion-cache.conf" "$HOST:/etc/nginx/snippets/devlarion-cache.conf"
scp -q "$REPO/server/growth-map/deploy/nginx.conf" "$HOST:/etc/nginx/snippets/devlarion-gm-ai.conf"
scp -q "$REPO/server/orders/devlarion-orders.service" "$HOST:/etc/systemd/system/devlarion-orders.service"

ssh "$HOST" bash -s <<'REMOTE'
set -euo pipefail
mkdir -p /var/www/certbot /var/lib/devlarion-orders
chown devlarion:devlarion /var/lib/devlarion-orders
ENVF=/opt/devlarion/classic/server/orders/.env
[ -f "$ENVF" ] || cp /opt/devlarion/classic/server/orders/.env.example "$ENVF"
chown root:devlarion "$ENVF"; chmod 640 "$ENVF"
# Службу заказов запускаем из исходников сайта
sed -i 's#^WorkingDirectory=.*#WorkingDirectory=/opt/devlarion/classic#; s#^EnvironmentFile=.*#EnvironmentFile=-/opt/devlarion/classic/server/orders/.env#; s#^ExecStart=.*#ExecStart=/usr/local/bin/node server/orders/server.mjs#' /etc/systemd/system/devlarion-orders.service
systemctl daemon-reload; systemctl enable devlarion-orders >/dev/null 2>&1; systemctl restart devlarion-orders

python3 - <<'PY'
p='/etc/nginx/sites-available/devlarion.conf'; s=open(p).read()
head='    server_name devlarion.ru;\n'
for inc in ['snippets/devlarion-ru-redirects.conf','snippets/devlarion-orders.conf']:
    if inc not in s:
        i=s.index(head)+len(head); s=s[:i]+'    include '+inc+';\n'+s[i:]
open(p,'w').write(s)
PY

if [ ! -f /etc/letsencrypt/live/devlarion.com/fullchain.pem ]; then
  # Сначала только HTTP-часть, чтобы certbot прошёл проверку
  cat > /etc/nginx/sites-enabled/devlarion-com-acme.conf <<'NGX'
server { listen 80; listen [::]:80; server_name devlarion.com www.devlarion.com; location /.well-known/acme-challenge/ { root /var/www/certbot; } location / { return 404; } }
NGX
  nginx -t && systemctl reload nginx
  certbot certonly --webroot -w /var/www/certbot -d devlarion.com -d www.devlarion.com --non-interactive --agree-tos --register-unsafely-without-email
  rm -f /etc/nginx/sites-enabled/devlarion-com-acme.conf
fi
ln -sfn /etc/nginx/sites-available/devlarion-com.conf /etc/nginx/sites-enabled/devlarion-com.conf
nginx -t 2>&1 | tail -1
systemctl reload nginx
REMOTE
echo "Готово: https://devlarion.com, заказы: ssh $HOST nano /opt/devlarion/classic/server/orders/.env (ключи ЮKassa и бота), затем systemctl restart devlarion-orders"
