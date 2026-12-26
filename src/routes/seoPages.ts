import { Router, Request, Response } from "express";
import { config } from "../config.js";
import { DbAdapter } from "../db/database.js";
import { CHECK_LANDING_PAGES, CheckLandingPage, findCheckPageBySlug } from "../seo/checkPages.js";

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderCheckHubHtml(): string {
  const canonical = `${config.appUrl}/check`;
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
  <meta name="description" content="Alle 12 kostenlosen 30-Sekunden-Prüfungen für Shopify-Shops: EmpCo Green Claims, GPSR, EUDR 2027 (Kaffee, Kakao, Holz, Papier) und EU-Batteriepass." />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="stylesheet" href="/assets/styles.css?v=2" />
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
        <a href="/app?demo=1" class="btn btn-primary btn-sm">Admin-Demo öffnen</a>
      </div>
    </div>
  </header>

  <main class="container" style="padding: 48px 24px 72px;">
    <div class="section-header">
      <p class="eyebrow-text">Kostenlose 30-Sekunden-Prüfungen · EU-Hosting · Read-Only</p>
      <h1 style="font-size:34px; margin-bottom:12px;">EU-Compliance-Checks nach Branche &amp; Verordnung</h1>
      <p>Wähle deine Branche oder EU-Verordnung, prüfe deinen Shopify-Shop kostenlos auf Abmahn- und Pflichtlücken und sichere dich gegen Bußgelder ab.</p>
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "KredoPass — EU Compliance & Digital Product Passport Autopilot",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, Shopify Admin",
        url: canonical,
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
  <link rel="stylesheet" href="/assets/styles.css?v=2" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <header class="site-header">
    <div class="site-header-inner">
      <a href="/" class="brand-mark"><span class="brand-dot" aria-hidden="true"></span><span>KredoPass</span></a>
      <nav class="site-nav">
        <a href="/">Startseite</a>
        <a href="/check">Alle 12 EU-Checks</a>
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
          <a href="/check" class="btn btn-secondary btn-sm">Alle 12 Checks ansehen →</a>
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

  <script src="/assets/landing.js" defer></script>
</body>
</html>`;
}

export function createSeoRouter(db: DbAdapter): Router {
  const router = Router();

  // Hub page listing all 12 programmatic compliance checks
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
      { loc: `${base}/check`, priority: "0.9", changefreq: "weekly" },
      ...CHECK_LANDING_PAGES.map((p) => ({
        loc: `${base}/check/${p.slug}`,
        priority: "0.85",
        changefreq: "weekly",
      })),
      { loc: `${base}/docs`, priority: "0.7", changefreq: "monthly" },
      { loc: `${base}/privacy`, priority: "0.4", changefreq: "monthly" },
      { loc: `${base}/terms`, priority: "0.4", changefreq: "monthly" },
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
      "> Hosted in the EU (Germany), zero customer PII stored, zero-JavaScript Liquid Theme App Extension.",
      "",
      "KredoPass helps Shopify merchants selling in the EU and DACH region (DE, AT, CH) comply with:",
      "- EU EmpCo Directive (EU) 2024/825 (Green Claims scanner, 1-click safe rewrite with undo, certificate substantiation)",
      "- EU GPSR Regulation (EU) 2023/988 (Manufacturer, EU Responsible Person & safety blocks via native Shopify metafields)",
      "- EU Deforestation Regulation (EU) 2023/1115 (EUDR commodity detection, DDS references & 5-year SHA-256 audit packs)",
      "- EU Battery Regulation (EU) 2023/1542 & ESPR Digital Product Passports (multilingual QR passports + SVG/PNG QR print downloads)",
      "",
      "## Free 30-Second Public Compliance Scanners",
      ...CHECK_LANDING_PAGES.map(
        (p) => `- ${p.h1} (${p.deadlineLabel}): ${config.appUrl}/check/${p.slug}`
      ),
      "",
      "## Documentation & Support",
      `- App Guide: ${config.appUrl}/docs`,
      `- Privacy Policy (GDPR & Swiss nDSG): ${config.appUrl}/privacy`,
      `- Support: ${config.appUrl}/support`,
    ];
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(lines.join("\n"));
  });

  return router;
}
