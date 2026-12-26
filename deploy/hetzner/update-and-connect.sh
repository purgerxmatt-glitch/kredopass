#!/usr/bin/env bash
# ==============================================================================
# KredoPass — 1-Line Server Updater & Shopify Connector
# Usage via SSH (root@188.245.0.176):
#   curl -fsSL https://raw.githubusercontent.com/purgerxmatt-glitch/kredopass/main/deploy/hetzner/update-and-connect.sh | bash
# ==============================================================================
set -euo pipefail

APP_DIR="/opt/kredopass"
SHOPIFY_CLIENT_ID="790415b7b0edb2deec865548ddd37c4f"

if [ ! -d "${APP_DIR}/.git" ]; then
  echo "FEHLER: ${APP_DIR} wurde nicht gefunden."
  exit 1
fi

echo "==> [1/3] Lade neueste KredoPass-Version (Impressum + Shopify 2026 App Bridge)..."
cd "${APP_DIR}"
git fetch origin main
git reset --hard origin/main

echo ""
echo "==> [2/3] Verbinde Shopify App (Client-ID: ${SHOPIFY_CLIENT_ID})..."
CURRENT_SECRET=$(grep -E '^SHOPIFY_API_SECRET=' .env | cut -d= -f2- || true)

if [ -n "${CURRENT_SECRET}" ]; then
  echo "Es ist bereits ein Shopify-Geheimschluessel gespeichert."
  read -r -p "Neuen Geheimschluessel eingeben? (leer lassen + Enter zum Behalten): " NEW_SECRET < /dev/tty || true
else
  echo "Bitte kopiere jetzt aus Shopify (Ustawienia -> Klucz tajny klienta) deinen Geheimschluessel."
  read -r -p "Shopify Geheimschluessel hier einfuegen (Strg+Shift+V) und Enter druecken: " NEW_SECRET < /dev/tty || true
fi

NEW_SECRET="${NEW_SECRET//[[:space:]]/}"

python3 - "${APP_DIR}/.env" "${SHOPIFY_CLIENT_ID}" "${NEW_SECRET}" <<'PY'
import sys

env_path, client_id, new_secret = sys.argv[1], sys.argv[2], sys.argv[3]
with open(env_path, "r", encoding="utf-8") as f:
    lines = f.read().splitlines()

out = []
seen_key = False
seen_secret = False
for line in lines:
    if line.startswith("SHOPIFY_API_KEY="):
        out.append(f"SHOPIFY_API_KEY={client_id}")
        seen_key = True
    elif line.startswith("SHOPIFY_API_SECRET="):
        if new_secret:
            out.append(f"SHOPIFY_API_SECRET={new_secret}")
        else:
            out.append(line)
        seen_secret = True
    else:
        out.append(line)

if not seen_key:
    out.append(f"SHOPIFY_API_KEY={client_id}")
if not seen_secret:
    out.append(f"SHOPIFY_API_SECRET={new_secret}")

with open(env_path, "w", encoding="utf-8") as f:
    f.write("\n".join(out) + "\n")
PY
chmod 600 "${APP_DIR}/.env"

echo ""
echo "==> [3/3] Baue und starte KredoPass neu (~30 Sekunden)..."
docker compose up -d --build

echo ""
echo "========================================================================"
echo "  FERTIG! KredoPass laeuft jetzt mit Impressum & Shopify-Verbindung!"
echo "  Pruefen: https://app.kredopass.com/impressum"
echo "========================================================================"
