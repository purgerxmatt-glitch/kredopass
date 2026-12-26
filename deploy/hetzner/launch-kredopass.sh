#!/usr/bin/env bash
# ==============================================================================
# KredoPass — 1-Line Hetzner Auto-Launcher (Ubuntu 24.04 ARM64 / x86_64)
# Usage inside Hetzner Web Console:
#   curl -fsSL https://raw.githubusercontent.com/purgerxmatt-glitch/kredopass/main/deploy/hetzner/launch-kredopass.sh | bash
# ==============================================================================
set -euo pipefail

APP_DOMAIN="${APP_DOMAIN:-app.kredopass.com}"
SUPPORT_EMAIL="${SUPPORT_EMAIL:-support@kredopass.com}"
REPO_URL="${REPO_URL:-https://github.com/purgerxmatt-glitch/kredopass.git}"

echo "==> [1/6] Ensuring 2 GB swapfile..."
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> [2/6] Installing system tools & configuring UFW firewall (22, 80, 443)..."
export DEBIAN_FRONTEND=noninteractive
apt-get -o DPkg::Lock::Timeout=120 update -y
apt-get -o DPkg::Lock::Timeout=120 install -y ca-certificates curl gnupg git ufw jq openssl

ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> [3/6] Installing Docker Engine & Compose plugin..."
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get -o DPkg::Lock::Timeout=120 update -y
  apt-get -o DPkg::Lock::Timeout=120 install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi

echo "==> [4/6] Downloading KredoPass into /opt/kredopass..."
mkdir -p /opt/kredopass /opt/kredopass-backups
if [ -d /opt/kredopass/.git ]; then
  git -C /opt/kredopass pull --ff-only
else
  rm -rf /opt/kredopass
  git clone "${REPO_URL}" /opt/kredopass
fi

echo "==> [5/6] Generating secure .env & daily PostgreSQL backup cron..."
if [ ! -f /opt/kredopass/.env ]; then
  DB_PASS=$(openssl rand -hex 20)
  ENC_KEY=$(openssl rand -hex 32)
  INBOUND_SECRET=$(openssl rand -hex 24)
  cat <<EOF > /opt/kredopass/.env
NODE_ENV=production
PORT=3000
APP_DOMAIN=${APP_DOMAIN}
APP_URL=https://${APP_DOMAIN}
PUBLIC_PASSPORT_BASE_URL=https://${APP_DOMAIN}/p
SUPPORT_EMAIL=${SUPPORT_EMAIL}
POSTGRES_USER=kredopass
POSTGRES_PASSWORD=${DB_PASS}
POSTGRES_DB=kredopass
DATABASE_URL=postgres://kredopass:${DB_PASS}@postgres:5432/kredopass
UPLOAD_DIR=/app/uploads
APP_ENCRYPTION_KEY=${ENC_KEY}
SHOPIFY_API_KEY=
SHOPIFY_API_SECRET=
SHOPIFY_API_VERSION=2026-10
SHOPIFY_SCOPES=read_products,write_products,read_content,write_content,read_metaobjects,write_metaobjects
AI_PROVIDER=local
AI_API_KEY=
AI_MODEL=mistral-small-latest
AI_BASE_URL=https://api.mistral.ai/v1
INBOUND_VAULT_DOMAIN=docs.kredopass.com
INBOUND_WEBHOOK_SECRET=${INBOUND_SECRET}
ENABLE_DEMO_MODE=true
EOF
  chmod 600 /opt/kredopass/.env
fi

cat <<'BKP' > /usr/local/bin/kredopass-backup.sh
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date +%Y-%m-%d_%H%M)
cd /opt/kredopass
set -a && source .env && set +a
docker compose exec -T postgres pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" \
  | gzip > "/opt/kredopass-backups/kredopass_${STAMP}.sql.gz"
find /opt/kredopass-backups -name "*.sql.gz" -mtime +30 -delete
BKP
chmod +x /usr/local/bin/kredopass-backup.sh
(crontab -l 2>/dev/null | grep -v kredopass-backup.sh || true; echo "30 2 * * * /usr/local/bin/kredopass-backup.sh") | crontab -

echo "==> [6/6] Building & starting KredoPass + PostgreSQL 16 + Caddy Auto-HTTPS..."
cd /opt/kredopass
docker compose up -d --build

echo ""
echo "========================================================================"
echo "  FERTIG! KredoPass laeuft jetzt live mit automatischem HTTPS unter:"
echo "    https://${APP_DOMAIN}"
echo "    https://${APP_DOMAIN}/app?demo=1"
echo "    https://${APP_DOMAIN}/check"
echo "========================================================================"
