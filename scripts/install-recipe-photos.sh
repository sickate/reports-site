#!/bin/bash
# Run once from the repository root on maru with sudo.
set -euo pipefail
cd "$(dirname "$0")"
site=$(readlink -f /etc/nginx/sites-enabled/reports.instap.net)
test -f "$site"
if ! /usr/bin/python3 -c 'import PIL.Image' 2>/dev/null; then
  apt-get install -y python3-pil
fi
id recipe-photos >/dev/null 2>&1 || useradd --system --home-dir /var/lib/recipe-photos --shell /usr/sbin/nologin recipe-photos
install -d -o recipe-photos -g recipe-photos -m 700 /var/lib/recipe-photos
install -Dm644 recipe-photos.py /usr/local/lib/recipe-photos/server.py
awk -F'|' 'NF >= 4 { print $2 }' ../src/reports/2026-12-recipes/recipes.js > /usr/local/lib/recipe-photos/dishes.txt
chmod 644 /usr/local/lib/recipe-photos/dishes.txt
grep -qx XYZ /usr/local/lib/recipe-photos/dishes.txt
cat >/etc/systemd/system/recipe-photos.service <<'UNIT'
[Unit]
Description=Recipe photo album
After=network.target
[Service]
User=recipe-photos
Group=recipe-photos
StateDirectory=recipe-photos
StateDirectoryMode=0700
ExecStart=/usr/bin/python3 /usr/local/lib/recipe-photos/server.py
Restart=on-failure
UMask=0077
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
MemoryMax=512M
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable recipe-photos
systemctl restart recipe-photos
for i in {1..10}; do
  if [[ $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3174/api/recipe-photos/XYZ) == 200 ]]; then break; fi
  sleep 1
done
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3174/api/recipe-photos/XYZ)" = 200
backup=$(mktemp)
cp "$site" "$backup"
if ! grep -q 'location \^~ /api/recipe-photos/' "$site"; then
  test "$(grep -Ec '^[[:space:]]*location / *\{' "$site")" = 1
  sed -i '/^[[:space:]]*location \/ *{/i\    location ^~ /api/recipe-photos/ { client_max_body_size 4m; proxy_pass http://127.0.0.1:3174; }' "$site"
fi
if ! nginx -t || ! systemctl reload nginx; then
  cat "$backup" > "$site"
  exit 1
fi
echo "Installed. Site backup: $backup."
