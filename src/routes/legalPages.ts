import { Router, Request, Response } from "express";
import { config } from "../config.js";

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function legalShell(title: string, subtitle: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)} | KredoPass</title>
  <link rel="stylesheet" href="/assets/styles.css?v=2" />
</head>
<body>
  <header class="passport-topbar">
    <div class="passport-topbar-inner">
      <a href="/" class="brand-mark">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>KredoPass</span>
      </a>
      <nav style="display:flex; gap:14px; font-size:13.5px;">
        <a href="/docs">Docs</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/impressum">Impressum</a>
        <a href="/support">Support</a>
      </nav>
    </div>
  </header>

  <main class="passport-shell">
    <article class="passport-card">
      <p class="eyebrow-text">${esc(subtitle)}</p>
      <h1 style="font-size:26px; margin-bottom:14px;">${esc(title)}</h1>
      <div style="display:flex; flex-direction:column; gap:14px; color:var(--ink-secondary); font-size:14.5px; line-height:1.65;">
        ${bodyHtml}
      </div>
    </article>
  </main>
</body>
</html>`;
}

export function createLegalAndDocsRouter(): Router {
  const router = Router();
  const supportEmail = config.supportEmail;

  // Required by Shopify App Store submission guidelines (Privacy Policy URL)
  router.get("/privacy", (_req: Request, res: Response) => {
    const html = legalShell(
      "Datenschutzerklärung / Privacy Policy (EU-DSGVO & Schweizer nDSG)",
      "EU Hosting (Germany) · Swiss Operator (nDSG) · Zero Customer PII",
      `
        <p><strong>1. Verantwortlicher / Controller:</strong> Matthias Purger, Steinstrasse 40, 8106 Adlikon bei Regensdorf, Schweiz, E-Mail: <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>. Die Datenbearbeitung erfolgt gemäß dem Schweizer Bundesgesetz über den Datenschutz (<strong>nDSG / revDSG</strong>) sowie der EU-Datenschutz-Grundverordnung (<strong>DSGVO / GDPR</strong>; EU-Angemessenheitsbeschluss für die Schweiz).</p>
        <p><strong>2. Datenminimierung (Keine Kundendaten / Zero Customer PII):</strong> KredoPass verarbeitet ausschließlich Produkt-, Lieferanten- und Shop-Metadaten (z. B. Produkttitel, Beschreibungen, SKU/GTIN, Herstellerangaben und hochgeladene Konformitätsnachweise). KredoPass liest oder speichert <strong>keine Endkundendaten</strong> (keine Bestellungen, Namen oder Adressen von Shop-Käufern).</p>
        <p><strong>3. EU-Hosting &amp; Auftragsverarbeitung:</strong> Alle Anwendungsserver und Datenbanken werden ausschließlich in der Europäischen Union (Hetzner Online GmbH, Deutschland) betrieben. Es werden keine Google-Fonts-CDNs und keine Werbe-Tracker eingebunden.</p>
        <p><strong>4. Optionale KI-Dokumentenextraktion:</strong> Wenn ein Händler Lieferanten-PDFs zur automatischen Extraktion hochlädt, werden diese nur zur Auslesung von Produkt- und Herstellerdaten verarbeitet (standardmäßig lokal auf dem EU-Server oder über einen konfigurierten EU-KI-Anbieter wie Mistral AI).</p>
        <p><strong>5. Shopify GDPR Webhooks &amp; Löschung:</strong> KredoPass unterstützt alle obligatorischen Shopify-Datenschutz-Webhooks (<code>customers/data_request</code>, <code>customers/redact</code>, <code>shop/redact</code>). Bei Deinstallation werden API-Tokens sofort ungültig gemacht; bei <code>shop/redact</code> werden alle Shop-Daten vollständig gelöscht.</p>
        <p><strong>6. Rechte betroffener Personen:</strong> Auskunft, Berichtigung, Löschung und Datenübertragbarkeit gemäß DSGVO Art. 15–20 sowie Schweizer nDSG jederzeit per E-Mail an <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>.</p>
      `
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  // Terms of Service + Legal Advice Disclaimer (important liability shield)
  router.get("/terms", (_req: Request, res: Response) => {
    const html = legalShell(
      "Nutzungsbedingungen / Terms of Service",
      "Technical Compliance Assistance — Not Legal Advice",
      `
        <p><strong>1. Leistungsumfang:</strong> KredoPass ist ein technisches Dokumentations-, Prüf- und Automatisierungswerkzeug für Shopify-Händler zur Strukturierung von Produktangaben (GPSR, EmpCo, EUDR, Digitaler Produktpass).</p>
        <p><strong>2. Keine Rechtsberatung (Wichtiger Haftungsausschluss):</strong> KredoPass und die enthaltenen KI-gestützten Prüfungen, Formulierungsvorschläge und Vorlagen stellen <strong>keine Rechts-, Steuer- oder Compliance-Beratung</strong> dar. Die rechtliche Verantwortung für die Richtigkeit, Vollständigkeit und Konformität aller veröffentlichten Produktangaben, Umweltbehauptungen und Lieferantennachweise verbleibt ausschließlich beim jeweiligen Händler.</p>
        <p><strong>3. Abrechnung über Shopify Billing:</strong> Alle kostenpflichtigen Tarife werden ausschließlich über die offizielle Shopify Billing API abgerechnet und können jederzeit im Shopify Admin gekündigt oder gewechselt werden.</p>
        <p><strong>4. Verfügbarkeit &amp; Datensicherung:</strong> Wir betreiben tägliche Backups und stellen einen 1-Klick-Export (SHA-256 Audit-ZIP) bereit, damit Händler ihre Nachweise jederzeit lokal archivieren können.</p>
        <p><strong>5. Kontakt &amp; Impressum:</strong> Matthias Purger, Steinstrasse 40, 8106 Adlikon bei Regensdorf, Schweiz, E-Mail: <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>.</p>
      `
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  // Dedicated Swiss / DACH Impressum (Art. 3 Abs. 1 lit. s CH-UWG / § 5 DDG)
  router.get("/impressum", (_req: Request, res: Response) => {
    const html = legalShell(
      "Impressum / Legal Notice",
      "Angaben gemäß Schweizer UWG Art. 3 Abs. 1 lit. s",
      `
        <p><strong>Betreiber / Verantwortlicher:</strong><br />Matthias Purger<br />Steinstrasse 40<br />8106 Adlikon bei Regensdorf<br />Schweiz</p>
        <p><strong>Kontakt:</strong><br />E-Mail: <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a></p>
        <p><strong>Hinweis (Keine Rechtsberatung):</strong> KredoPass ist ein technisches Software-Werkzeug zur Strukturierung von Produkt- und Nachweisdaten und ersetzt keine Rechts-, Steuer- oder Compliance-Beratung.</p>
      `
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  // App Documentation (Required/recommended for Shopify App Store listing)
  router.get("/docs", (_req: Request, res: Response) => {
    const html = legalShell(
      "KredoPass Dokumentation / App Guide",
      "Setup in 3 Minutes · Built for Shopify Ready",
      `
        <h2 style="font-size:18px; color:var(--ink);">1. Installation &amp; Erster Risiko-Scan</h2>
        <p>Nach der Installation im Shopify App Store scannt KredoPass automatisch deinen Produktkatalog über die Shopify GraphQL Admin API auf EmpCo Green Claims (RL 2024/825), fehlende GPSR-Herstellerangaben (VO 2023/988), EUDR-Rohstoffe (2027) sowie EU-Batteriepass-Pflichten (Feb 2027).</p>
        <h2 style="font-size:18px; color:var(--ink);">2. Zero-JS Storefront Block aktivieren (Online Store 2.0)</h2>
        <p>Öffne im Shopify Admin <em>Onlineshop → Themes → Anpassen → Produktvorlage → Block hinzufügen → KredoPass EU Compliance</em>. Der Block liest direkt aus dem nativen Metafeld <code>product.metafields.kredopass.compliance_passport</code> und lädt <strong>0 KB externes JavaScript</strong>.</p>
        <h2 style="font-size:18px; color:var(--ink);">3. Lieferanten-Nachweise &amp; Magic-Links</h2>
        <p>Lade Lieferanten-PDFs im Tab <em>Dokumenten-Agent</em> hoch oder sende deinem Lieferanten einen einmaligen Magic-Link (ohne Login). Nach deiner 1-Klick-Freigabe werden GPSR-, EUDR- und Produktpass-Daten automatisch synchronisiert.</p>
        <h2 style="font-size:18px; color:var(--ink);">4. QR-Produktpässe &amp; SHA-256 Audit-Archiv</h2>
        <p>Unter <em>QR-Produktpässe</em> kannst du druckfertige SVG/PNG QR-Codes für Verpackungen herunterladen sowie das vollständige SHA-256-gehashte Prüf-Archiv als ZIP exportieren.</p>
      `
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  // Support Page (Required for Shopify App Store listing)
  router.get("/support", (_req: Request, res: Response) => {
    const html = legalShell(
      "KredoPass Support",
      "Merchant Support · EU Business Hours",
      `
        <p>Hast du Fragen zur Einrichtung, zur Shopify Theme Extension oder zu deinem Tarif?</p>
        <p><strong>E-Mail Support:</strong> <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a> (Antwortzeit i. d. R. innerhalb von 24 Stunden werktags).</p>
        <p><strong>Hilfreiche Links:</strong> <a href="/docs">Einrichtungs-Anleitung (Docs)</a> · <a href="/app?demo=1">Interaktive Demo</a> · <a href="/">30-Sekunden-Risiko-Check</a></p>
      `
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  return router;
}
