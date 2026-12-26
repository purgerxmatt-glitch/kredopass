import { Router, Request, Response } from "express";
import { config } from "../config.js";

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveLang(req: Request): "de" | "en" {
  const q = String(req.query.lang || "").toLowerCase();
  if (q === "de" || q === "en") return q;
  const accept = String(req.headers["accept-language"] || "").toLowerCase();
  if (accept.startsWith("de")) return "de";
  if (accept) return "en";
  return "de";
}

function flagSwitcherHtml(path: string, lang: "de" | "en"): string {
  const deActive = lang === "de" ? " is-active" : "";
  const enActive = lang === "en" ? " is-active" : "";
  return `
    <div class="lang-switch" role="group" aria-label="Language">
      <a href="${esc(path)}?lang=de" class="lang-btn${deActive}" title="Deutsch">
        <svg class="flag-svg" viewBox="0 0 16 11" aria-hidden="true"><rect width="16" height="3.7" fill="#111827"/><rect y="3.7" width="16" height="3.7" fill="#dc2626"/><rect y="7.4" width="16" height="3.6" fill="#facc15"/></svg>
        <span>DE</span>
      </a>
      <a href="${esc(path)}?lang=en" class="lang-btn${enActive}" title="English">
        <svg class="flag-svg" viewBox="0 0 16 11" aria-hidden="true"><rect width="16" height="11" fill="#1d4ed8"/><path d="M0 0 L16 11 M16 0 L0 11" stroke="#fff" stroke-width="2.2"/><path d="M0 0 L16 11 M16 0 L0 11" stroke="#dc2626" stroke-width="1"/><path d="M8 0 V11 M0 5.5 H16" stroke="#fff" stroke-width="3.2"/><path d="M8 0 V11 M0 5.5 H16" stroke="#dc2626" stroke-width="1.8"/></svg>
        <span>EN</span>
      </a>
    </div>`;
}

function legalShell(path: string, lang: "de" | "en", title: string, subtitle: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)} | KredoPass</title>
  <link rel="stylesheet" href="/assets/styles.css?v=3" />
</head>
<body>
  <header class="passport-topbar">
    <div class="passport-topbar-inner">
      <a href="/?lang=${lang}" class="brand-mark">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>KredoPass</span>
      </a>
      <nav style="display:flex; align-items:center; gap:14px; font-size:13.5px; flex-wrap:wrap;">
        <a href="/docs?lang=${lang}">Docs</a>
        <a href="/privacy?lang=${lang}">Privacy</a>
        <a href="/terms?lang=${lang}">Terms</a>
        <a href="/impressum?lang=${lang}">${lang === "en" ? "Legal Notice" : "Impressum"}</a>
        <a href="/support?lang=${lang}">Support</a>
        ${flagSwitcherHtml(path, lang)}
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
  router.get("/privacy", (req: Request, res: Response) => {
    const lang = resolveLang(req);
    const html =
      lang === "en"
        ? legalShell(
            "/privacy",
            "en",
            "Privacy Policy (EU GDPR & Swiss FADP / nDSG)",
            "EU Hosting (Germany) · Swiss Operator · Zero Customer PII",
            `
        <p><strong>1. Data Controller:</strong> Matthias Purger, Steinstrasse 40, 8106 Adlikon bei Regensdorf, Switzerland, Email: <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>. Data processing complies with the Swiss Federal Act on Data Protection (<strong>FADP / nDSG</strong>) and the EU General Data Protection Regulation (<strong>GDPR</strong>; EU adequacy decision for Switzerland).</p>
        <p><strong>2. Data Minimization (Zero Customer PII):</strong> KredoPass exclusively processes merchant product, supplier, and store metadata (e.g., product titles, descriptions, SKU/GTIN, manufacturer details, and uploaded compliance certificates). KredoPass does <strong>not</strong> access, read, or store any end-customer personal data (no orders, buyer names, or buyer addresses).</p>
        <p><strong>3. EU Hosting &amp; Infrastructure:</strong> All application servers and PostgreSQL databases run strictly in the European Union (Hetzner Online GmbH, Germany). No Google Fonts CDNs, third-party ad pixels, or cross-site trackers are loaded.</p>
        <p><strong>4. Optional Document Extraction:</strong> When a merchant uploads supplier PDFs for structured compliance extraction, files are processed solely to extract manufacturer, GPSR, EUDR, and battery fields (locally on our EU server by default).</p>
        <p><strong>5. Shopify GDPR Webhooks &amp; Deletion:</strong> KredoPass implements all mandatory Shopify compliance webhooks (<code>customers/data_request</code>, <code>customers/redact</code>, <code>shop/redact</code>). Uninstalling immediately revokes stored API tokens; <code>shop/redact</code> permanently purges all store records.</p>
        <p><strong>6. Your Rights:</strong> Request access, correction, deletion, or portability under GDPR Art. 15–20 and Swiss FADP anytime via <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>.</p>
      `
          )
        : legalShell(
            "/privacy",
            "de",
            "Datenschutzerklärung / Privacy Policy (EU-DSGVO & Schweizer nDSG)",
            "EU Hosting (Germany) · Swiss Operator (nDSG) · Zero Customer PII",
            `
        <p><strong>1. Verantwortlicher / Controller:</strong> Matthias Purger, Steinstrasse 40, 8106 Adlikon bei Regensdorf, Schweiz, E-Mail: <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>. Die Datenbearbeitung erfolgt gemäß dem Schweizer Bundesgesetz über den Datenschutz (<strong>nDSG / revDSG</strong>) sowie der EU-Datenschutz-Grundverordnung (<strong>DSGVO / GDPR</strong>; EU-Angemessenheitsbeschluss für die Schweiz).</p>
        <p><strong>2. Datenminimierung (Keine Kundendaten / Zero Customer PII):</strong> KredoPass verarbeitet ausschließlich Produkt-, Lieferanten- und Shop-Metadaten (z. B. Produkttitel, Beschreibungen, SKU/GTIN, Herstellerangaben und hochgeladene Konformitätsnachweise). KredoPass liest oder speichert <strong>keine Endkundendaten</strong> (keine Bestellungen, Namen oder Adressen von Shop-Käufern).</p>
        <p><strong>3. EU-Hosting &amp; Auftragsverarbeitung:</strong> Alle Anwendungsserver und Datenbanken werden ausschließlich in der Europäischen Union (Hetzner Online GmbH, Deutschland) betrieben. Es werden keine Google-Fonts-CDNs und keine Werbe-Tracker eingebunden.</p>
        <p><strong>4. Optionale KI-Dokumentenextraktion:</strong> Wenn ein Händler Lieferanten-PDFs zur automatischen Extraktion hochlädt, werden diese nur zur Auslesung von Produkt- und Herstellerdaten verarbeitet (standardmäßig lokal auf dem EU-Server).</p>
        <p><strong>5. Shopify GDPR Webhooks &amp; Löschung:</strong> KredoPass unterstützt alle obligatorischen Shopify-Datenschutz-Webhooks (<code>customers/data_request</code>, <code>customers/redact</code>, <code>shop/redact</code>). Bei Deinstallation werden API-Tokens sofort ungültig gemacht; bei <code>shop/redact</code> werden alle Shop-Daten vollständig gelöscht.</p>
        <p><strong>6. Rechte betroffener Personen:</strong> Auskunft, Berichtigung, Löschung und Datenübertragbarkeit gemäß DSGVO Art. 15–20 sowie Schweizer nDSG jederzeit per E-Mail an <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>.</p>
      `
          );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  // Terms of Service + Legal Advice Disclaimer
  router.get("/terms", (req: Request, res: Response) => {
    const lang = resolveLang(req);
    const html =
      lang === "en"
        ? legalShell(
            "/terms",
            "en",
            "Terms of Service",
            "Technical Compliance Tool — Not Legal Advice",
            `
        <p><strong>1. Scope of Service:</strong> KredoPass is a technical documentation, catalog-scanning, and workflow automation tool for Shopify merchants structuring EU product compliance data (EmpCo, GPSR, EUDR, Digital Product &amp; Battery Passports).</p>
        <p><strong>2. No Legal Advice (Important Disclaimer):</strong> KredoPass and its automated checks, rewrite suggestions, and templates do <strong>not</strong> constitute legal, tax, or regulatory counsel. Legal responsibility for the accuracy, completeness, and compliance of all published product statements, environmental claims, and supplier certificates remains solely with the merchant.</p>
        <p><strong>3. Billing via Shopify App Pricing:</strong> All paid plans are billed exclusively through Shopify App Pricing and may be upgraded, downgraded, or canceled anytime inside Shopify Admin.</p>
        <p><strong>4. Availability &amp; Audit Export:</strong> We operate daily encrypted backups and provide 1-click SHA-256 Audit ZIP exports so merchants can retain local copies of all evidence records anytime.</p>
        <p><strong>5. Operator &amp; Contact:</strong> Matthias Purger, Steinstrasse 40, 8106 Adlikon bei Regensdorf, Switzerland, Email: <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>.</p>
      `
          )
        : legalShell(
            "/terms",
            "de",
            "Nutzungsbedingungen / Terms of Service",
            "Technical Compliance Assistance — Not Legal Advice",
            `
        <p><strong>1. Leistungsumfang:</strong> KredoPass ist ein technisches Dokumentations-, Prüf- und Automatisierungswerkzeug für Shopify-Händler zur Strukturierung von Produktangaben (GPSR, EmpCo, EUDR, Digitaler Produktpass).</p>
        <p><strong>2. Keine Rechtsberatung (Wichtiger Haftungsausschluss):</strong> KredoPass und die enthaltenen Prüfungen, Formulierungsvorschläge und Vorlagen stellen <strong>keine Rechts-, Steuer- oder Compliance-Beratung</strong> dar. Die rechtliche Verantwortung für die Richtigkeit, Vollständigkeit und Konformität aller veröffentlichten Produktangaben, Umweltbehauptungen und Lieferantennachweise verbleibt ausschließlich beim jeweiligen Händler.</p>
        <p><strong>3. Abrechnung über Shopify App Pricing:</strong> Alle kostenpflichtigen Tarife werden ausschließlich über Shopify App Pricing abgerechnet und können jederzeit im Shopify Admin gekündigt oder gewechselt werden.</p>
        <p><strong>4. Verfügbarkeit &amp; Datensicherung:</strong> Wir betreiben tägliche Backups und stellen einen 1-Klick-Export (SHA-256 Audit-ZIP) bereit, damit Händler ihre Nachweise jederzeit lokal archivieren können.</p>
        <p><strong>5. Kontakt &amp; Impressum:</strong> Matthias Purger, Steinstrasse 40, 8106 Adlikon bei Regensdorf, Schweiz, E-Mail: <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a>.</p>
      `
          );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  // Dedicated Swiss / DACH Impressum
  router.get("/impressum", (req: Request, res: Response) => {
    const lang = resolveLang(req);
    const html =
      lang === "en"
        ? legalShell(
            "/impressum",
            "en",
            "Legal Notice / Impressum",
            "Swiss UWG Art. 3(1)(s) Operator Disclosure",
            `
        <p><strong>Operator / Responsible Entity:</strong><br />Matthias Purger<br />Steinstrasse 40<br />8106 Adlikon bei Regensdorf<br />Switzerland</p>
        <p><strong>Contact:</strong><br />Email: <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a></p>
        <p><strong>Notice (Not Legal Advice):</strong> KredoPass is a technical software tool for structuring product and supplier compliance documentation and does not replace legal, tax, or regulatory counsel.</p>
      `
          )
        : legalShell(
            "/impressum",
            "de",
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

  // App Documentation & Theme Extension Onboarding Guide
  router.get("/docs", (req: Request, res: Response) => {
    const lang = resolveLang(req);
    const html =
      lang === "en"
        ? legalShell(
            "/docs",
            "en",
            "KredoPass Documentation & Setup Guide",
            "Setup in 3 Minutes · Built for Shopify Ready",
            `
        <h2 style="font-size:18px; color:var(--ink);">1. Installation &amp; Initial EU Compliance Scan</h2>
        <p>After installing from the Shopify App Store, open KredoPass inside Shopify Admin. Using Shopify-Managed Installation and the GraphQL Admin API (2026-10), KredoPass automatically imports your catalog and scans for EmpCo Green Claims (Dir. 2024/825), GPSR gaps (Reg. 2023/988), EUDR commodities (2027), and EU Battery Passport requirements (Feb 18, 2027).</p>
        <h2 style="font-size:18px; color:var(--ink);">2. Enable the Zero-JS Storefront Theme App Block (Online Store 2.0)</h2>
        <p>In Shopify Admin, open <em>Online Store → Themes → Customize → Product template → Add block → Apps → KredoPass EU Compliance</em> and click <strong>Save</strong>. The Liquid block reads directly from the native metafield <code>product.metafields.kredopass.compliance_passport</code> and loads <strong>0 KB of external JavaScript</strong>.</p>
        <h2 style="font-size:18px; color:var(--ink);">3. Supplier PDF Extraction &amp; No-Login Magic Links</h2>
        <p>Open the <em>Document Agent</em> tab to upload supplier certificates/datasheets or generate a no-login Supplier Magic Link. After your 1-click approval, verified GPSR, EUDR, and Battery Passport data syncs directly into native Shopify metafields.</p>
        <h2 style="font-size:18px; color:var(--ink);">4. 5-Language QR Product Passports &amp; SHA-256 Audit ZIP</h2>
        <p>In the <em>QR Passports</em> tab, open any product's multilingual passport page (EN/DE/FR/IT/ES), download print-ready SVG/PNG QR codes for packaging, or export your tamper-evident SHA-256 hash-chained Audit ZIP.</p>
      `
          )
        : legalShell(
            "/docs",
            "de",
            "KredoPass Dokumentation / App Guide",
            "Setup in 3 Minuten · Built for Shopify Ready",
            `
        <h2 style="font-size:18px; color:var(--ink);">1. Installation &amp; Erster Risiko-Scan</h2>
        <p>Nach der Installation im Shopify App Store scannt KredoPass automatisch deinen Produktkatalog über die Shopify GraphQL Admin API (2026-10) auf EmpCo Green Claims (RL 2024/825), fehlende GPSR-Herstellerangaben (VO 2023/988), EUDR-Rohstoffe (2027) sowie EU-Batteriepass-Pflichten (18.02.2027).</p>
        <h2 style="font-size:18px; color:var(--ink);">2. Zero-JS Storefront Block aktivieren (Online Store 2.0)</h2>
        <p>Öffne im Shopify Admin <em>Onlineshop → Themes → Anpassen → Produktvorlage → Block hinzufügen → Apps → KredoPass EU Compliance</em> und klicke auf <strong>Speichern</strong>. Der Block liest direkt aus dem nativen Metafeld <code>product.metafields.kredopass.compliance_passport</code> und lädt <strong>0 KB externes JavaScript</strong>.</p>
        <h2 style="font-size:18px; color:var(--ink);">3. Lieferanten-Nachweise &amp; Magic-Links</h2>
        <p>Lade Lieferanten-PDFs im Tab <em>Dokumenten-Agent</em> hoch oder sende deinem Lieferanten einen einmaligen Magic-Link (ohne Login). Nach deiner 1-Klick-Freigabe werden GPSR-, EUDR- und Produktpass-Daten automatisch synchronisiert.</p>
        <h2 style="font-size:18px; color:var(--ink);">4. QR-Produktpässe &amp; SHA-256 Audit-Archiv</h2>
        <p>Unter <em>QR-Produktpässe</em> kannst du druckfertige SVG/PNG QR-Codes für Verpackungen herunterladen sowie das vollständige SHA-256-gehashte Prüf-Archiv als ZIP exportieren.</p>
      `
          );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  // Support Page
  router.get("/support", (req: Request, res: Response) => {
    const lang = resolveLang(req);
    const html =
      lang === "en"
        ? legalShell(
            "/support",
            "en",
            "KredoPass Support",
            "Merchant Support · EU Business Hours",
            `
        <p>Need help with installation, the Zero-JS Theme App Extension, supplier PDFs, or your subscription plan?</p>
        <p><strong>Email Support:</strong> <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a> (typical response within 24 hours on business days).</p>
        <p><strong>Helpful Links:</strong> <a href="/docs?lang=en">Setup Documentation</a> · <a href="/app?demo=1&lang=en">Interactive Admin Demo</a> · <a href="/?lang=en">Free 30-Second EU Check</a></p>
      `
          )
        : legalShell(
            "/support",
            "de",
            "KredoPass Support",
            "Merchant Support · EU Business Hours",
            `
        <p>Hast du Fragen zur Einrichtung, zur Shopify Theme Extension oder zu deinem Tarif?</p>
        <p><strong>E-Mail Support:</strong> <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a> (Antwortzeit i. d. R. innerhalb von 24 Stunden werktags).</p>
        <p><strong>Hilfreiche Links:</strong> <a href="/docs?lang=de">Einrichtungs-Anleitung (Docs)</a> · <a href="/app?demo=1&lang=de">Interaktive Demo</a> · <a href="/?lang=de">30-Sekunden-Risiko-Check</a></p>
      `
          );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  return router;
}
