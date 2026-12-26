#!/usr/bin/env bash
# ==============================================================================
# KredoPass — One-Command Hetzner Cloud Ubuntu 24.04 Setup Script
# Recommended VPS: Hetzner CX22 / CX32 in Falkenstein (fsn1) or Nuremberg (nbg1)
# ==============================================================================
set -euo pipefail

echo "==> [0/5] Ensuring 2 GB swapfile (smooth Docker builds on 1 GB CPX02)..."
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> [1/5] Updating Ubuntu and installing Docker + UFW..."
apt-get update -y
apt-get install -y ca-certificates curl gnupg ufw jq openssl

if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi

echo "==> [2/5] Configuring UFW firewall (22, 80, 443 only)..."
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> [3/5] Preparing /opt/kredopass and daily PostgreSQL backup cron..."
mkdir -p /opt/kredopass /opt/kredopass-backups

cat <<'EOF' > /usr/local/bin/kredopass-backup.sh
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date +%Y-%m-%d_%H%M)
cd /opt/kredopass
docker compose exec -T postgres pg_dump -U "${POSTGRES_USER:-kredopass}" "${POSTGRES_DB:-kredopass}" \
  | gzip > "/opt/kredopass-backups/kredopass_${STAMP}.sql.gz"
find /opt/kredopass-backups -name "*.sql.gz" -mtime +30 -delete
EOF
chmod +x /usr/local/bin/kredopass-backup.sh
(crontab -l 2>/dev/null | grep -v kredopass-backup.sh; echo "30 2 * * * /usr/local/bin/kredopass-backup.sh") | crontab -

echo "==> [4/5] Detecting static outbound IPv4 (REQUIRED for Shopify IP Allowlist)..."
STATIC_IPV4=$(curl -4 -fsS https://ifconfig.me || hostname -I | awk '{print $1}')

echo "==> [5/5] Setup complete!"
echo ""
echo "=========================================================================="
echo "  NEXT STEPS FOR KREDOPASS ON HETZNER:"
echo "  1. Point DNS A-Record of app.kredopass.com -> ${STATIC_IPV4}"
echo "  2. In Shopify Dev Dashboard -> Security -> IP Allowlist, add:"
echo "       ${STATIC_IPV4}/32"
echo "  3. Copy project files to /opt/kredopass, fill in .env, then run:"
echo "       cd /opt/kredopass && docker compose up -d --build"
echo "=========================================================================="
