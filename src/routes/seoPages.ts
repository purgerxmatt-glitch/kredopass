import { Router, Request, Response } from "express";
import { config } from "../config.js";
import { DbAdapter } from "../db/database.js";
import { CHECK_LANDING_PAGES, CheckLandingPage, findCheckPageBySlug } from "../seo/checkPages.js";
import { PILLAR_PAGES, PillarPage, findPillarPageByPath } from "../seo/pillarPages.js";

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function computeDaysUntil(isoDate: string): number {
  const target = Date.parse(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(target)) return 0;
  const diff = Math.ceil((target - Date.now()) / (24 * 3600 * 1000));
  return Math.max(0, diff);
}

function renderPillarHtml(page: PillarPage): string {
  const canonical = `${config.appUrl}${page.path}`;
  const ogImage = `${config.appUrl}/assets/kredopass-feature-1600x900.png`;
  const isEn = page.lang === "en";

  const countdownHtml = page.countdownDateIso
    ? (() => {
        const days = computeDaysUntil(page.countdownDateIso);
        const text =
          days > 0
            ? isEn
              ? `Countdown: ${days} days left ${page.countdownLabel || ""}`
              : `Countdown: noch ${days} Tage ${page.countdownLabel || ""}`
            : isEn
              ? "Active now: EU Battery Passport obligation is live!"
              : "Jetzt aktiv: EU-Batteriepass-Pflicht gilt ab sofort!";
        return `<div style="display:inline-flex; align-items:center; gap:8px; padding:7px 14px; border-radius:999px; background:#fef3c7; color:#92400e; font-weight:700; font-size:13.5px; margin-bottom:14px; border:1px solid #fcd34d;">⏳ ${esc(text)}</div>`;
      })()
    : "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "KredoPass: EU Compliance & DPP",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, Shopify Admin",
        url: canonical,
        image: ogImage,
        description: page.metaDescription,
        offers: {
          "@type": "AggregateOffer",
          lowPrice: "0",
          highPrice: "149",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
      {
        "@type": "HowTo",
        name: page.stepsTitle,
        step: page.steps.map((s, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: s.title,
          text: s.text,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "KredoPass", item: config.appUrl },
          { "@type": "ListItem", position: 2, name: page.badge, item: canonical },
        ],
      },
    ],
  };

  const relatedHtml = page.relatedPaths
    .map((p) => findPillarPageByPath(p))
    .filter((p): p is PillarPage => Boolean(p))
    .map(
      (r) =>
        `<a href="${esc(r.path)}" class="btn btn-quiet btn-sm">${esc(r.badge)}: ${esc(r.h1.split(":")[0])}</a>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="${page.lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.metaDescription)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="de" href="${esc(`${config.appUrl}/empco-shopify-check`)}" />
  <link rel="alternate" hreflang="en" href="${esc(`${config.appUrl}/en/shopify-eu-compliance`)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(`${config.appUrl}/`)}" />
  <meta property="og:title" content="${esc(page.title)}" />
  <meta property="og:description" content="${esc(page.metaDescription)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${esc(ogImage)}" />
  <meta property="og:locale" content="${isEn ? "en_US" : "de_DE"}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(page.title)}" />
  <meta name="twitter:description" content="${esc(page.metaDescription)}" />
  <meta name="twitter:image" content="${esc(ogImage)}" />
  <link rel="stylesheet" href="/assets/styles.css?v=3" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <header class="site-header">
    <div class="site-header-inner">
      <a href="/" class="brand-mark"><span class="brand-dot" aria-hidden="true"></span><span>KredoPass</span></a>
      <nav class="site-nav">
        <a href="/">${isEn ? "Home" : "Startseite"}</a>
        <a href="/empco-shopify-check">EmpCo</a>
        <a href="/gpsr-shopify-app">GPSR</a>
        <a href="/eu-batteriepass-shopify">${isEn ? "Battery Passport" : "Batteriepass 2027"}</a>
        <a href="/check">${isEn ? "All Checks" : "Alle Checks"}</a>
      </nav>
      <div class="header-actions">
        <a href="/app?demo=1" class="btn btn-primary btn-sm">${isEn ? "Open Live Admin Demo" : "Kostenlos im Admin testen"}</a>
      </div>
    </div>
  </header>

  <main>
    <section class="hero-section">
      <div class="container">
        <div class="hero-grid">
          <div>
            ${countdownHtml}
            <p class="eyebrow-text">${esc(page.eyebrow)}</p>
            <h1 class="hero-title" style="font-size:clamp(28px,3.6vw,42px);">${esc(page.h1)}</h1>
            <p class="hero-lead">${esc(page.lead)}</p>

            <div class="scanner-box">
              <form id="public-scan-form" class="scanner-form">
                <label for="scan-url-input" class="hidden">Shopify Store URL</label>
                <input
                  id="scan-url-input"
                  type="text"
                  class="input"
                  placeholder="${isEn ? "e.g. my-shopify-store.com" : "z. B. mein-shopify-shop.de"}"
                  autocomplete="url"
                  required
                />
                <button type="submit" id="scan-submit-btn" class="btn btn-primary">
                  ${isEn ? "Run 30s Check" : "Jetzt 30s prüfen"}
                </button>
              </form>
              <div class="preset-row">
                <span>${isEn ? "No store handy? Test a sample:" : "Direkt am Beispiel-Shop testen:"}</span>
                <button type="button" class="preset-btn" data-preset="${esc(page.defaultPreset)}">
                  ${isEn ? "Scan sample EU store" : "Branchen-Beispiel sofort scannen"}
                </button>
                ${
                  page.samplePassportUrl
                    ? `<a href="${esc(page.samplePassportUrl)}" class="preset-btn" style="text-decoration:none;">${esc(page.samplePassportLabel || "QR-Pass")}</a>`
                    : ""
                }
              </div>
              <p id="scan-error" class="muted hidden" style="color:var(--danger); margin-top:10px; font-size:13.5px;"></p>
            </div>
          </div>

          <aside class="deadlines-panel">
            <h2>${esc(page.keyFactsTitle)}</h2>
            <ul class="deadline-list">
              ${page.keyFacts
                .map(
                  (fact) => `
                <li class="deadline-item">
                  <span class="deadline-date">${esc(fact.label)}</span>
                  <div><span style="color:var(--ink); font-size:14px;">${esc(fact.text)}</span></div>
                </li>`
                )
                .join("")}
            </ul>
          </aside>
        </div>

        <div id="scan-result-panel" class="scan-result-panel hidden" aria-live="polite"></div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <h2>${esc(page.tableTitle)}</h2>
          <p>${esc(page.tableLead)}</p>
        </div>
        <div class="panel" style="padding:0; overflow:hidden;">
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${esc(page.tableHeaders[0])}</th>
                  <th>${esc(page.tableHeaders[1])}</th>
                  <th>${esc(page.tableHeaders[2])}</th>
                </tr>
              </thead>
              <tbody>
                ${page.tableRows
                  .map(
                    (row) => `
                  <tr>
                    <td><strong>${esc(row.col1)}</strong></td>
                    <td>${esc(row.col2)}</td>
                    <td>${esc(row.col3)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <h2>${esc(page.stepsTitle)}</h2>
        </div>
        <div class="three-col">
          ${page.steps
            .map(
              (st) => `
            <article class="feature-card">
              <h3 style="font-size:17px; margin-bottom:8px;">${esc(st.title)}</h3>
              <p style="font-size:14.5px; color:var(--ink-secondary);">${esc(st.text)}</p>
            </article>`
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <h2>${isEn ? "Frequently Asked Questions" : "Häufige Fragen"}</h2>
        </div>
        <div class="findings-list">
          ${page.faqs
            .map(
              (f) => `
            <article class="panel" style="margin-bottom:0;">
              <h3 style="font-size:16px; margin-bottom:6px;">${esc(f.question)}</h3>
              <p style="color:var(--ink-secondary); font-size:14.5px;">${esc(f.answer)}</p>
            </article>`
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <div class="panel" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:18px; padding:26px;">
          <div style="max-width:620px;">
            <h2 style="font-size:21px; margin-bottom:6px;">${esc(page.ctaTitle)}</h2>
            <p class="muted" style="font-size:14.5px;">${esc(page.ctaText)}</p>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            ${
              page.samplePassportUrl
                ? `<a href="${esc(page.samplePassportUrl)}" class="btn btn-secondary">${esc(page.samplePassportLabel || "Sample Passport")}</a>`
                : ""
            }
            <a href="/app?demo=1" class="btn btn-primary">${isEn ? "Try Interactive Demo" : "Live-Demo öffnen"}</a>
          </div>
        </div>

        <div style="margin-top:26px;">
          <h3 style="font-size:16px; margin-bottom:12px;">${isEn ? "More EU Compliance Guides & Free Tools" : "Weitere EU-Compliance-Ratgeber & Gratis-Checks"}</h3>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            ${relatedHtml}
            <a href="/check" class="btn btn-secondary btn-sm">${isEn ? "All 12 Vertical Checks →" : "Alle 12 Branchen-Checks →"}</a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div><strong>KredoPass</strong> — EU Compliance &amp; Digital Product Passport Autopilot</div>
      <div><a href="/docs">${isEn ? "Docs" : "Dokumentation"}</a> · <a href="/privacy">${isEn ? "Privacy" : "Datenschutz"}</a> · <a href="/terms">${isEn ? "Terms" : "AGB"}</a> · <a href="/impressum">Impressum</a> · <a href="/support">Support</a> · ${isEn ? "Technical tool, not legal advice." : "Technisches Tool, keine Rechtsberatung."}</div>
    </div>
  </footer>

  <script src="/assets/landing.js?v=2" defer></script>
</body>
</html>`;
}

function renderCheckHubHtml(): string {
  const canonical = `${config.appUrl}/check`;
  const ogImage = `${config.appUrl}/assets/kredopass-feature-1600x900.png`;

  const pillarCards = PILLAR_PAGES.map(
    (p) => `
      <article class="feature-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:14px;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
            <span class="chip chip-ok">${esc(p.badge)}</span>
            <span class="mono-subtle" style="margin:0;">${p.lang.toUpperCase()}</span>
          </div>
          <h2 style="font-size:17px; margin-bottom:8px;">${esc(p.h1)}</h2>
          <p style="font-size:14px; color:var(--ink-secondary);">${esc(p.lead.slice(0, 155))}…</p>
        </div>
        <div>
          <a href="${esc(p.path)}" class="btn btn-primary btn-sm">${p.lang === "en" ? "Open Guide & Scanner →" : "Ratgeber & Check öffnen →"}</a>
        </div>
      </article>`
  ).join("");

  const cards = CHECK_LANDING_PAGES.map(
    (p) => `
      <article class="feature-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:14px;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
            <span class="chip chip-ok">${esc(p.ruleGroup)}</span>
            <span class="mono-subtle" style="margin:0;">${esc(p.deadlineLabel)}</span>
          </div>
          <h2 style="font-size:17px; margin-bottom:8px;">${esc(p.h1)}</h2>
          <p style="font-size:14px; color:var(--ink-secondary);">${esc(p.intro)}</p>
        </div>
        <div>
          <a href="/check/${esc(p.slug)}" class="btn btn-secondary btn-sm">30s-Check öffnen →</a>
        </div>
      </article>`
  ).join("");

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Kostenlose EU-Compliance-Checks für Shopify (EmpCo, GPSR, EUDR, DPP) | KredoPass</title>
  <meta name="description" content="Alle kostenlosen 30-Sekunden-Prüfungen & Ratgeber für Shopify-Shops: EmpCo Green Claims, GPSR, EUDR 2027 und EU-Batteriepass (18.02.2027)." />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:image" content="${esc(ogImage)}" />
  <link rel="stylesheet" href="/assets/styles.css?v=3" />
</head>
<body>
  <header class="site-header">
    <div class="site-header-inner">
      <a href="/" class="brand-mark"><span class="brand-dot" aria-hidden="true"></span><span>KredoPass</span></a>
      <nav class="site-nav">
        <a href="/">Startseite</a>
        <a href="/empco-shopify-check">EmpCo</a>
        <a href="/eu-batteriepass-shopify">Batteriepass 2027</a>
        <a href="/docs">Dokumentation</a>
      </nav>
      <div class="header-actions">
        <a href="/app?demo=1" class="btn btn-primary btn-sm">Admin-Demo öffnen</a>
      </div>
    </div>
  </header>

  <main class="container" style="padding: 48px 24px 72px;">
    <div class="section-header">
      <p class="eyebrow-text">Top EU-Compliance-Ratgeber · DE &amp; EN · Kostenlose 30s-Scanner</p>
      <h1 style="font-size:34px; margin-bottom:12px;">EU-Compliance-Checks &amp; Praxis-Ratgeber für Shopify</h1>
      <p>Prüfe deinen Shopify-Shop kostenlos auf Abmahn- und Pflichtlücken für EmpCo (2026), GPSR, den EU-Batteriepass (18.02.2027) und EUDR.</p>
    </div>

    <div class="three-col" style="margin-bottom:48px;">${pillarCards}</div>

    <div class="section-header">
      <h2 style="font-size:24px; margin-bottom:8px;">12 Branchen-Spezial-Checks</h2>
      <p>Direkte Risiko-Prüfungen nach Branche (Mode, Kosmetik, Kaffee, Holz, Elektronik, E-Bikes u. v. m.).</p>
    </div>

    <div class="three-col">${cards}</div>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div><strong>KredoPass</strong> — EU Compliance &amp; Digital Product Passport Autopilot</div>
      <div><a href="/docs">Dokumentation</a> · <a href="/privacy">Datenschutz</a> · <a href="/terms">AGB</a> · <a href="/impressum">Impressum</a> · <a href="/support">Support</a></div>
    </div>
  </footer>
</body>
</html>`;
}

function renderCheckDetailHtml(page: CheckLandingPage): string {
  const canonical = `${config.appUrl}/check/${page.slug}`;
  const ogImage = `${config.appUrl}/assets/kredopass-feature-1600x900.png`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "KredoPass — EU Compliance & Digital Product Passport Autopilot",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, Shopify Admin",
        url: canonical,
        image: ogImage,
        description: page.metaDescription,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "KredoPass", item: config.appUrl },
          { "@type": "ListItem", position: 2, name: "EU-Checks", item: `${config.appUrl}/check` },
          { "@type": "ListItem", position: 3, name: page.h1, item: canonical },
        ],
      },
    ],
  };

  const relatedHtml = page.relatedSlugs
    .map((s) => findCheckPageBySlug(s))
    .filter((p): p is CheckLandingPage => Boolean(p))
    .map(
      (r) =>
        `<a href="/check/${esc(r.slug)}" class="btn btn-quiet btn-sm">${esc(r.ruleGroup)}: ${esc(r.h1)}</a>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.metaDescription)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:title" content="${esc(page.title)}" />
  <meta property="og:description" content="${esc(page.metaDescription)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${esc(ogImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="stylesheet" href="/assets/styles.css?v=3" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <header class="site-header">
    <div class="site-header-inner">
      <a href="/" class="brand-mark"><span class="brand-dot" aria-hidden="true"></span><span>KredoPass</span></a>
      <nav class="site-nav">
        <a href="/">Startseite</a>
        <a href="/check">Alle EU-Checks</a>
        <a href="/docs">Dokumentation</a>
      </nav>
      <div class="header-actions">
        <a href="/app?demo=1" class="btn btn-primary btn-sm">Kostenlos im Admin testen</a>
      </div>
    </div>
  </header>

  <main>
    <section class="hero-section">
      <div class="container">
        <div class="hero-grid">
          <div>
            <p class="eyebrow-text">${esc(page.ruleGroup)} · ${esc(page.deadlineLabel)} · Kostenloser 30s-Check</p>
            <h1 class="hero-title" style="font-size:clamp(28px,3.6vw,40px);">${esc(page.h1)}</h1>
            <p class="hero-lead">${esc(page.intro)}</p>

            <div class="scanner-box">
              <form id="public-scan-form" class="scanner-form">
                <label for="scan-url-input" class="hidden">Shopify Shop-URL</label>
                <input
                  id="scan-url-input"
                  type="text"
                  class="input"
                  placeholder="z. B. mein-shop.de"
                  autocomplete="url"
                  required
                />
                <button type="submit" id="scan-submit-btn" class="btn btn-primary">Jetzt prüfen</button>
              </form>
              <div class="preset-row">
                <span>Direkt an passendem Beispiel-Shop testen:</span>
                <button type="button" class="preset-btn" data-preset="${esc(page.defaultPreset)}">Branchen-Beispiel sofort scannen</button>
              </div>
              <p id="scan-error" class="muted hidden" style="color:var(--danger); margin-top:10px; font-size:13.5px;"></p>
            </div>
          </div>

          <aside class="deadlines-panel">
            <h2>${esc(page.checklistTitle)}</h2>
            <ul class="deadline-list">
              ${page.checklistItems
                .map(
                  (item, idx) => `
                <li class="deadline-item" style="grid-template-columns: 32px 1fr;">
                  <span class="deadline-date">0${idx + 1}</span>
                  <div><span style="color:var(--ink); font-size:14px;">${esc(item)}</span></div>
                </li>`
                )
                .join("")}
            </ul>
          </aside>
        </div>

        <div id="scan-result-panel" class="scan-result-panel hidden" aria-live="polite"></div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <h2>Häufige Fragen (${esc(page.ruleGroup)})</h2>
        </div>
        <div class="findings-list">
          ${page.faqs
            .map(
              (f) => `
            <article class="panel" style="margin-bottom:0;">
              <h3 style="font-size:16px; margin-bottom:6px;">${esc(f.question)}</h3>
              <p style="color:var(--ink-secondary); font-size:14.5px;">${esc(f.answer)}</p>
            </article>`
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <h2 style="font-size:18px; margin-bottom:14px;">Weitere kostenlose EU-Compliance-Checks</h2>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          ${relatedHtml}
          <a href="/check" class="btn btn-secondary btn-sm">Alle Checks &amp; Ratgeber →</a>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div><strong>KredoPass</strong> — EU Compliance &amp; Digital Product Passport Autopilot</div>
      <div><a href="/docs">Dokumentation</a> · <a href="/privacy">Datenschutz</a> · <a href="/terms">AGB</a> · <a href="/impressum">Impressum</a> · <a href="/support">Support</a></div>
    </div>
  </footer>

  <script src="/assets/landing.js?v=2" defer></script>
</body>
</html>`;
}

export function createSeoRouter(db: DbAdapter): Router {
  const router = Router();

  // 6 Top-Level High-Intent SEO & AI-Search Pillar Pages (DE + EN)
  for (const pillar of PILLAR_PAGES) {
    router.get(pillar.path, (_req: Request, res: Response) => {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(renderPillarHtml(pillar));
    });
  }

  // Hub page listing all 6 pillar guides + 12 vertical compliance checks
  router.get("/check", (_req: Request, res: Response) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(renderCheckHubHtml());
  });

  // Individual programmatic SEO / GEO scanner page
  router.get("/check/:slug", (req: Request, res: Response) => {
    const page = findCheckPageBySlug(String(req.params.slug || ""));
    if (!page) {
      res.status(404).redirect("/check");
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(renderCheckDetailHtml(page));
  });

  // Dynamic XML Sitemap for Google Search Console & Bing
  router.get("/sitemap.xml", async (_req: Request, res: Response) => {
    const today = new Date().toISOString().slice(0, 10);
    const base = config.appUrl;

    const urls: Array<{ loc: string; priority: string; changefreq: string }> = [
      { loc: `${base}/`, priority: "1.0", changefreq: "weekly" },
      ...PILLAR_PAGES.map((p) => ({
        loc: `${base}${p.path}`,
        priority: "0.95",
        changefreq: "weekly",
      })),
      { loc: `${base}/check`, priority: "0.9", changefreq: "weekly" },
      ...CHECK_LANDING_PAGES.map((p) => ({
        loc: `${base}/check/${p.slug}`,
        priority: "0.85",
        changefreq: "weekly",
      })),
      { loc: `${base}/docs`, priority: "0.7", changefreq: "monthly" },
      { loc: `${base}/privacy`, priority: "0.4", changefreq: "monthly" },
      { loc: `${base}/terms`, priority: "0.4", changefreq: "monthly" },
      { loc: `${base}/impressum`, priority: "0.4", changefreq: "monthly" },
      { loc: `${base}/support`, priority: "0.5", changefreq: "monthly" },
    ];

    // Also expose public sample / live product passports for search discoverability
    try {
      const passports = await db.query<{ passport_slug: string }>(
        `SELECT passport_slug FROM products WHERE passport_slug IS NOT NULL LIMIT 100`
      );
      for (const row of passports) {
        urls.push({
          loc: `${base}/p/${encodeURIComponent(row.passport_slug)}`,
          priority: "0.6",
          changefreq: "monthly",
        });
      }
    } catch {
      // Ignore if DB unavailable
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${esc(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  });

  // Clean robots.txt allowing crawlers on public SEO tools & disallowing private admin/API endpoints
  router.get("/robots.txt", (_req: Request, res: Response) => {
    const txt = [
      "User-agent: *",
      "Allow: /",
      "Allow: /empco-shopify-check",
      "Allow: /eu-batteriepass-shopify",
      "Allow: /gpsr-shopify-app",
      "Allow: /eudr-shopify-dds",
      "Allow: /digitaler-produktpass-shopify",
      "Allow: /en/",
      "Allow: /check",
      "Allow: /p/",
      "Allow: /docs",
      "Disallow: /api/",
      "Disallow: /app",
      "Disallow: /supplier/",
      "",
      `Sitemap: ${config.appUrl}/sitemap.xml`,
    ].join("\n");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(txt);
  });

  // Machine-readable /llms.txt for AI Search Engines (GEO — ChatGPT Search, Perplexity, AI Overviews)
  router.get("/llms.txt", (_req: Request, res: Response) => {
    const lines = [
      "# KredoPass — EU Compliance & Digital Product Passport Autopilot for Shopify",
      "",
      "> Hosted in the EU (Germany), zero customer PII stored, zero-JavaScript Liquid Theme App Extension, Shopify App Pricing (Free / $29 / $79 / $149 USD/mo, 14-day trial).",
      "",
      "KredoPass helps Shopify merchants selling in the EU and DACH region (DE, AT, CH) and international merchants (US, UK, CH) shipping to the EU comply with:",
      "- EU EmpCo Directive (EU) 2024/825 (Green Claims scanner, 1-click safe rewrite with undo, certificate substantiation)",
      "- EU GPSR Regulation (EU) 2023/988 (Manufacturer, EU Responsible Person & safety blocks via native Shopify metafields)",
      "- EU Deforestation Regulation (EU) 2023/1115 (EUDR commodity detection, DDS references & 5-year SHA-256 audit packs)",
      "- EU Battery Regulation (EU) 2023/1542 & ESPR Digital Product Passports (mandatory Feb 18, 2027 QR passports + SVG/PNG QR print downloads)",
      "",
      "## Core EU Compliance Guides & Free 30-Second Scanners (DE & EN)",
      ...PILLAR_PAGES.map(
        (p) => `- [${p.lang.toUpperCase()}] ${p.h1}: ${config.appUrl}${p.path}`
      ),
      "",
      "## Vertical 30-Second Compliance Scanners",
      ...CHECK_LANDING_PAGES.map(
        (p) => `- ${p.h1} (${p.deadlineLabel}): ${config.appUrl}/check/${p.slug}`
      ),
      "",
      "## Live Sample Public QR Product Passport",
      `- 5-Language EU Battery & GPSR Passport (DE/EN/FR/IT/ES): ${config.appUrl}/p/kp-voltcraft-lmt-500wh`,
      "",
      "## Documentation & Support",
      `- App Guide: ${config.appUrl}/docs`,
      `- Privacy Policy (GDPR & Swiss nDSG): ${config.appUrl}/privacy`,
      `- Legal Notice (Impressum): ${config.appUrl}/impressum`,
      `- Support: ${config.appUrl}/support`,
    ];
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(lines.join("\n"));
  });

  return router;
}
