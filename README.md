# KredoPass — EU Compliance & Digital Product Passport Autopilot (Shopify · Hetzner Edition)

**100 % EU Self-Hosted · Keine Google-Abhängigkeiten · Zero-JS Shopify Storefront Block**

KredoPass schützt EU-Shopify-Shops automatisiert vor Abmahn- und Pflicht-Risiken aus:
- **EmpCo Green Claims (EU-RL 2024/825)** – Scan + 1-Klick Safe Rewrite mit Undo + Zertifikats-Verknüpfung
- **GPSR (VO (EU) 2023/988)** – Hersteller, EU-Verantwortlicher & Sicherheitshinweise via nativer Shopify-Metafelder
- **EUDR (VO (EU) 2023/1115)** – Rohstoff-Erkennung, DDS-Referenznummern & 5-Jahres-Lieferantenarchiv
- **EU Digitaler Produktpass & Batteriepass (VO (EU) 2023/1542)** – Öffentliche 5-sprachige QR-Pässe (GS1-kompatibel) & druckfertige SVG/PNG QR-Codes

---

## Schnellstart lokal

```bash
npm install
npm run build
npm start
```

- Öffentlicher 30s Web-Scanner: `http://localhost:3000/`
- Interaktive Shopify-Admin-Demo: `http://localhost:3000/app?demo=1`
- Beispiel-QR-Produktpass (5 Sprachen): `http://localhost:3000/p/kp-voltcraft-lmt-500wh`
- Lieferanten-Upload-Portal (ohne Login): `http://localhost:3000/supplier/demo-voltcraft-2027`

## Tests ausführen

```bash
npm run build && node --test tests/kredopass.test.mjs
```

---

## Deployment auf Hetzner Cloud (100 % getrennt von Google)

Empfohlen: **Hetzner Cloud CX22 oder CX32** in **Falkenstein (`fsn1`)** oder **Nürnberg (`nbg1`)** mit Ubuntu 24.04 (~5–8 €/Monat inkl. fester IPv4).

### 1. Server einrichten (ein Befehl auf dem Hetzner-VPS)
```bash
bash deploy/hetzner/setup-vps.sh
```
Das Skript installiert Docker, aktiviert die UFW-Firewall (nur Ports 22/80/443), richtet tägliche PostgreSQL-Backups ein und gibt deine **feste ausgehende IPv4-Adresse** aus.

### 2. DNS & Shopify Partner Dashboard konfigurieren
1. **DNS:** A-Record für `app.kredopass.com` auf deine Hetzner-IPv4 setzen (Caddy besorgt das Let's-Encrypt-SSL-Zertifikat automatisch).
2. **Shopify IP Allowlist (Pflicht seit Nov. 2026!):** Im Shopify Dev Dashboard unter *Security → IP Allowlist* deine Hetzner-IPv4 (`<DEINE_IP>/32`) eintragen.
3. **`.env` ausfüllen:** `cp .env.example .env` und `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `APP_ENCRYPTION_KEY` (via `openssl rand -hex 32`) sowie optional `AI_PROVIDER=mistral` + `AI_API_KEY` (Mistral AI in Paris/EU) setzen.

### 3. Live starten
```bash
cd /opt/kredopass
docker compose up -d --build
```

### 4. Shopify Theme Extension deployen
```bash
npx @shopify/cli app deploy
```

---

*Rechtlicher Hinweis: KredoPass ist ein technisches Dokumentations- und Automatisierungstool und ersetzt keine individuelle Rechtsberatung.*
