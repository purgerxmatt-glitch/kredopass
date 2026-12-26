(function () {
  const form = document.getElementById("public-scan-form");
  const input = document.getElementById("scan-url-input");
  const submitBtn = document.getElementById("scan-submit-btn");
  const errorBox = document.getElementById("scan-error");
  const resultPanel = document.getElementById("scan-result-panel");
  const installForm = document.getElementById("shopify-install-form");
  const installInput = document.getElementById("install-shop-domain");
  const params = new URLSearchParams(window.location.search);
  const hasHomeSwitcher = document.querySelectorAll("[data-set-lang]").length > 0;

  function detectLang() {
    if (!hasHomeSwitcher) {
      return document.documentElement.lang === "en" ? "en" : "de";
    }
    const q = (params.get("lang") || "").toLowerCase();
    if (q === "de" || q === "en") return q;
    try {
      const saved = localStorage.getItem("kredopass_lang");
      if (saved === "de" || saved === "en") return saved;
    } catch {
      // ignore
    }
    const navLang = String(navigator.language || "en").toLowerCase();
    return navLang.startsWith("de") ? "de" : "en";
  }

  let lang = detectLang();
  let lastScanData = null;

  const HOME_I18N = {
    de: {
      nav_scanner: "30s Risiko-Check",
      nav_checks: "Branchen-Checks",
      nav_pricing: "Preise",
      nav_passport: "Beispiel-Produktpass",
      nav_demo: "Live-Admin-Demo",
      nav_try: "Shopify App testen",
      hero_eyebrow: "EU-Hosting · Zero-JS Storefront · Shopify GraphQL 2026-10",
      hero_title: "EU-Compliance &amp; Produktpässe auf Autopilot für deinen Shopify-Shop.",
      hero_lead:
        "Scanne deinen Shop in 30 Sekunden auf verbotene Green Claims (EmpCo), fehlende GPSR-Herstellerangaben sowie EUDR- und Batteriepass-Pflichten 2027. Lieferanten-PDFs reinwerfen – unsere Agents erledigen Extraktion, Produktpass &amp; SHA-256-Prüfarchiv im Hintergrund.",
      scan_placeholder: "z. B. mein-shopify-shop.de",
      scan_btn: "Shop prüfen",
      scan_running: "Prüft…",
      preset_label: "Sofort testen ohne eigene URL:",
      preset_coffee: "Kaffee-Rösterei (EmpCo + EUDR)",
      preset_ebike: "E-Bike Shop (Batteriepass 2027)",
      preset_wood: "Holz-Manufaktur (GPSR + EUDR)",
      deadlines_title: "Aktuelle EU-Stichtage für Onlineshops",
      dl_active: "AKTIV",
      dl_gpsr_title: "GPSR (VO (EU) 2023/988)",
      dl_gpsr_desc: "Hersteller, Postanschrift &amp; EU-Verantwortlicher auf jeder Produktseite.",
      dl_empco_title: "EmpCo Green Claims (RL 2024/825)",
      dl_empco_desc: "Verbot von „klimaneutral“, „nachhaltig“ &amp; Eigen-Siegeln ohne anerkannten Nachweis.",
      dl_bat_title: "EU-Batteriepass (VO 2023/1542)",
      dl_bat_desc: "Pflicht-QR-Pass für E-Bike-, E-Scooter- (LMT), EV- &amp; Industriebatterien &gt;2 kWh.",
      dl_eudr_title: "EUDR KMU-Frist (VO 2023/1115)",
      dl_eudr_desc: "DDS-Referenznummer &amp; 5-Jahres-Nachweis für Kaffee, Kakao, Holz, Papier &amp; Kautschuk.",
      flow_eyebrow: "Automatisierung statt Papierkrieg",
      flow_title: "Drei Schritte – danach überwachen Agents deinen Katalog im Hintergrund",
      flow_lead:
        "Statt hunderte Felder von Hand einzutippen, liest der KredoPass Dokumenten-Agent bestehende Lieferanten-PDFs aus und schreibt geprüfte Daten direkt in native Shopify-Metafelder.",
      f1_step: "01 / SOFORT-SCAN",
      f1_title: "Abmahnrisiken im gesamten Katalog finden",
      f1_desc:
        "Automatische Prüfung aller Produkte &amp; Texte auf verbotene EmpCo-Aussagen (mit 1-Klick-Umformulierung &amp; Undo), fehlende GPSR-Felder sowie EUDR-/Batterie-Betroffenheit.",
      f2_step: "02 / DOKUMENTEN-AGENT",
      f2_title: "Lieferanten-PDFs reinwerfen oder Magic-Link senden",
      f2_desc:
        "Lade Zertifikate hoch, leite sie an deine Shop-Inbox weiter oder schicke Lieferanten einen Upload-Link ohne Login. KredoPass extrahiert DDS-Nummern, Hersteller &amp; Ablaufdaten.",
      f3_step: "03 / STOREFRONT &amp; AUDIT",
      f3_title: "Zero-JS Shop-Block, QR-Pass &amp; SHA-256 Archiv",
      f3_desc:
        "Native Liquid Theme App Extension (0 KB externes JavaScript, kein Lighthouse-Verlust), druckfertige SVG/PNG QR-Produktpässe in 5+ Sprachen und gehashtes Audit-ZIP.",
      price_eyebrow: "Transparente Abrechnung über Shopify App Pricing",
      price_title: "Kostenlos starten – zahlen erst bei Automatisierung &amp; Wachstum",
      price_lead: "14 Tage kostenlos testen in allen bezahlten Tarifen. Jederzeit direkt im Shopify Admin kündbar.",
      per_month: "/ Monat",
      p_free_sub: "Sofort-Check &amp; GPSR-Basis",
      p_free_list:
        "<li>Risiko-Scan bis 50 Produkte</li><li>Zero-JS GPSR Theme-Block</li><li>Öffentliche QR-Produktpässe</li><li>1 Lieferanten-Magic-Link</li>",
      p_starter_sub: "oder $278/Jahr · 14 Tage gratis",
      p_starter_list:
        "<li>Bis 500 Produkte + Weekly Watcher</li><li>EmpCo 1-Klick-Rewrites mit Undo</li><li>30 KI-PDF-Extraktionen / Monat</li><li>Lieferanten-Magic-Links</li><li>SHA-256 Audit-ZIP Export</li>",
      p_growth_sub: "oder $758/Jahr · 14 Tage gratis",
      p_growth_list:
        "<li>Bis 3.000 Produkte</li><li>150 KI-PDF-Extraktionen / Monat</li><li>EUDR DDS &amp; Chargen-Archiv</li><li>EU-Batteriepass (2027)</li><li>E-Mail-Weiterleitungs-Vault</li>",
      p_scale_sub: "oder $1.430/Jahr · 14 Tage gratis",
      p_scale_list:
        "<li>Bis 25.000 Produkte &amp; Nachweise</li><li>1.000 KI-Extraktionen / Monat</li><li>Echtzeit-Produkt-Wächter</li><li>5-Jahres-Audit-Vault &amp; Prio-Support</li>",
      btn_try_demo: "Im Demo-Admin testen",
      btn_trial_14: "14 Tage testen",
      install_title: "Direkt mit deinem Shopify-Shop verbinden oder Demo erkunden",
      install_desc:
        "Kein Google-Tracking, EU-Serverstandort (Hetzner Deutschland), minimalste Shopify-Rechte (keine Kundendaten).",
      btn_connect: "App verbinden",
      btn_open_demo: "Demo öffnen",
      guides_eyebrow: "EU-Compliance-Ratgeber &amp; kostenlose 30s-Checks",
      guides_title: "Direkt zur passenden EU-Verordnung für deinen Shopify-Shop",
      footer_links:
        '<a href="/docs?lang=de">Dokumentation</a> · <a href="/privacy?lang=de">Datenschutz</a> · <a href="/terms?lang=de">AGB</a> · <a href="/impressum?lang=de">Impressum</a> · <a href="/support?lang=de">Support</a> · Technisches Tool, keine Rechtsberatung.',
    },
    en: {
      nav_scanner: "30s Risk Check",
      nav_checks: "Industry Checks",
      nav_pricing: "Pricing",
      nav_passport: "Sample Passport",
      nav_demo: "Live Admin Demo",
      nav_try: "Try Shopify App",
      hero_eyebrow: "EU-Hosted · Zero-JS Storefront · Shopify GraphQL 2026-10",
      hero_title: "EU Compliance &amp; Digital Product Passports on Autopilot for Shopify.",
      hero_lead:
        "Scan your Shopify store in 30 seconds for banned EmpCo green claims, missing GPSR manufacturer details, EUDR commodities, and 2027 EU Battery Passport requirements. Drop in supplier PDFs — our agents handle extraction, QR passports &amp; SHA-256 audit vaults automatically.",
      scan_placeholder: "e.g. my-shopify-store.com",
      scan_btn: "Scan Store",
      scan_running: "Scanning…",
      preset_label: "Test instantly with a sample EU store:",
      preset_coffee: "Coffee Roaster (EmpCo + EUDR)",
      preset_ebike: "E-Bike Store (Battery Passport 2027)",
      preset_wood: "Woodcraft Brand (GPSR + EUDR)",
      deadlines_title: "Key EU Compliance Deadlines for Online Stores",
      dl_active: "ACTIVE",
      dl_gpsr_title: "GPSR (Reg. (EU) 2023/988)",
      dl_gpsr_desc: "Manufacturer, postal address &amp; EU Responsible Person required on every EU product page.",
      dl_empco_title: "EmpCo Green Claims (Dir. 2024/825)",
      dl_empco_desc: "Bans 'climate neutral', 'eco-friendly' &amp; self-made eco badges without verified proof.",
      dl_bat_title: "EU Battery Passport (Reg. 2023/1542)",
      dl_bat_desc: "Mandatory QR passport for e-bike / e-scooter (LMT), EV &amp; industrial batteries &gt;2 kWh.",
      dl_eudr_title: "EUDR SME Deadline (Reg. 2023/1115)",
      dl_eudr_desc: "DDS reference tracking &amp; 5-year audit archive for coffee, cocoa, wood, paper &amp; rubber.",
      flow_eyebrow: "Automation instead of compliance spreadsheets",
      flow_title: "Three Steps — Then Agents Monitor Your Catalog Automatically",
      flow_lead:
        "Instead of typing hundreds of compliance fields by hand, the KredoPass Document Agent extracts existing supplier PDFs and writes verified data straight into native Shopify metafields.",
      f1_step: "01 / INSTANT SCAN",
      f1_title: "Spot Legal Risks Across Your Entire Catalog",
      f1_desc:
        "Automatically checks every product &amp; description for banned EmpCo claims (with 1-click safe rewrite &amp; undo), missing GPSR fields, and EUDR / Battery obligations.",
      f2_step: "02 / DOCUMENT AGENT",
      f2_title: "Upload Supplier PDFs or Share a Magic Link",
      f2_desc:
        "Upload certificates, forward them to your shop inbox, or send suppliers a no-login upload link. KredoPass extracts DDS numbers, manufacturer details &amp; expiry dates.",
      f3_step: "03 / STOREFRONT &amp; AUDIT",
      f3_title: "Zero-JS Theme Block, QR Passports &amp; SHA-256 Vault",
      f3_desc:
        "Native Liquid Theme App Extension (0 KB external JavaScript, zero speed impact), print-ready SVG/PNG QR passports in 5+ languages, and hash-chained audit ZIPs.",
      price_eyebrow: "Transparent Billing via Shopify App Pricing",
      price_title: "Start Free — Pay Only as You Automate &amp; Scale",
      price_lead: "14-day free trial on all paid plans. Cancel or change plans anytime inside Shopify Admin.",
      per_month: "/ month",
      p_free_sub: "Instant Check &amp; GPSR Basics",
      p_free_list:
        "<li>Risk scan up to 50 products</li><li>Zero-JS GPSR Theme Block</li><li>Public 5-language QR Passports</li><li>1 Supplier Magic Link</li>",
      p_starter_sub: "or $278/yr · 14-day free trial",
      p_starter_list:
        "<li>Up to 500 products + Weekly Watcher</li><li>1-Click EmpCo rewrites with Undo</li><li>30 AI PDF extractions / month</li><li>Supplier Magic Links</li><li>SHA-256 Audit ZIP export</li>",
      p_growth_sub: "or $758/yr · 14-day free trial",
      p_growth_list:
        "<li>Up to 3,000 products</li><li>150 AI PDF extractions / month</li><li>EUDR DDS &amp; Batch Vault</li><li>EU Battery Passport (2027)</li><li>Inbound Email PDF Vault</li>",
      p_scale_sub: "or $1,430/yr · 14-day free trial",
      p_scale_list:
        "<li>Up to 25,000 products &amp; records</li><li>1,000 AI extractions / month</li><li>Real-time Product Watcher</li><li>5-Year Audit Vault &amp; Priority Support</li>",
      btn_try_demo: "Try Live Admin Demo",
      btn_trial_14: "Start 14-Day Trial",
      install_title: "Connect Your Shopify Store or Explore the Interactive Demo",
      install_desc:
        "Zero Google tracking, hosted in Germany (EU), minimal Shopify permissions (zero customer PII).",
      btn_connect: "Connect App",
      btn_open_demo: "Open Demo",
      guides_eyebrow: "EU Compliance Guides &amp; Free 30s Scanners",
      guides_title: "Jump Straight to Your EU Regulation for Shopify",
      footer_links:
        '<a href="/docs?lang=en">Documentation</a> · <a href="/privacy?lang=en">Privacy Policy</a> · <a href="/terms?lang=en">Terms</a> · <a href="/impressum?lang=en">Legal Notice</a> · <a href="/support?lang=en">Support</a> · Technical tool, not legal advice.',
    },
  };

  function applyHomeI18n() {
    if (!hasHomeSwitcher) return;
    document.documentElement.lang = lang;
    const dict = HOME_I18N[lang] || HOME_I18N.de;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.innerHTML = dict[k];
    });
    if (input && dict.scan_placeholder) input.placeholder = dict.scan_placeholder;
    const demoBtn = document.getElementById("nav-demo-btn");
    if (demoBtn) demoBtn.href = `/app?demo=1&lang=${lang}`;
    const passLink = document.getElementById("nav-passport-link");
    if (passLink) passLink.href = `/p/kp-voltcraft-lmt-500wh?lang=${lang}`;
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-lang") === lang);
    });
    if (lastScanData) renderResult(lastScanData);
  }

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function runScan(target) {
    errorBox.classList.add("hidden");
    errorBox.textContent = "";
    submitBtn.disabled = true;
    submitBtn.textContent = lang === "en" ? "Scanning…" : "Prüft…";

    try {
      const res = await fetch("/api/public/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      const rawText = await res.text();
      let data = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { error: `HTTP ${res.status}: ${rawText.slice(0, 140)}` };
      }
      if (!res.ok) {
        throw new Error(data.error || (lang === "en" ? "Scan failed." : "Scan konnte nicht abgeschlossen werden."));
      }
      lastScanData = data;
      renderResult(data);
    } catch (err) {
      errorBox.textContent = err.message || (lang === "en" ? "Scanning error." : "Fehler beim Scannen.");
      errorBox.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = lang === "en" ? "Scan Store" : "Shop prüfen";
    }
  }

  function renderResult(data) {
    const isEn = lang === "en";
    const scoreClass =
      data.overallScore < 50 ? "score-low" : data.overallScore < 80 ? "score-mid" : "score-high";
    const riskChipClass =
      data.riskLevel === "critical"
        ? "chip-danger"
        : data.riskLevel === "high"
          ? "chip-warn"
          : "chip-ok";
    const riskLabelMap = isEn
      ? { critical: "High Legal Risk", high: "Action Needed", medium: "Partially Covered", low: "Well Prepared" }
      : { critical: "Hohes Abmahnrisiko", high: "Handlungsbedarf", medium: "Teilweise abgedeckt", low: "Gut aufgestellt" };

    const findingsHtml =
      data.topFindings.length === 0
        ? `<p class="muted">${isEn ? "No critical EmpCo or GPSR gaps detected on the inspected public pages." : "Keine kritischen EmpCo- oder GPSR-Lücken auf den geprüften öffentlichen Seiten erkannt."}</p>`
        : data.topFindings
            .map((f) => {
              const sevChip =
                f.severity === "critical"
                  ? `<span class="chip chip-danger">${isEn ? "Critical" : "Kritisch"}</span>`
                  : f.severity === "high"
                    ? `<span class="chip chip-warn">${isEn ? "High" : "Hoch"}</span>`
                    : `<span class="chip chip-neutral">${isEn ? "Notice" : "Hinweis"}</span>`;
              const desc = isEn
                ? f.ruleFamily === "empco"
                  ? "Potential prohibited or unsubstantiated environmental claim under EU EmpCo Directive (EU) 2024/825."
                  : f.ruleFamily === "gpsr"
                    ? "Missing mandatory manufacturer, EU Responsible Person, or safety fields under GPSR (EU) 2023/988."
                    : f.ruleFamily === "eudr"
                      ? "Potential EUDR-regulated commodity requiring a verified DDS reference under Reg. (EU) 2023/1115."
                      : "Product requires structured Digital Product / Battery Passport fields under EU Reg. 2023/1542."
                : f.explanationDe;
              return `
                <article class="finding-row">
                  <div class="finding-row-top">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                      ${sevChip}
                      <span class="chip chip-neutral">${esc(f.ruleFamily.toUpperCase())}</span>
                      <span class="finding-quote">${esc(f.productTitle)}: „${esc(f.matchedText)}“</span>
                    </div>
                    <span class="finding-law">${esc(f.articleRef)}</span>
                  </div>
                  <p class="finding-desc">${esc(desc)}</p>
                  <p class="finding-fix">${isEn ? "Recommended action" : "Empfohlene Lösung"}: ${esc(f.suggestedRewrite)}</p>
                </article>`;
            })
            .join("");

    resultPanel.innerHTML = `
      <div class="scan-result-header">
        <div>
          <p class="eyebrow-text" style="margin-bottom:4px;">
            ${data.mode === "demo_preset" ? (isEn ? "Sample Industry Audit" : "Demo-Branchenprüfung") : (isEn ? "Live Scan Result" : "Live-Ergebnis")} · ${esc(data.targetUrl)}
          </p>
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span class="score-badge-lg ${scoreClass}">${data.overallScore}<small>/ 100</small></span>
            <span class="chip ${riskChipClass}">${esc(riskLabelMap[data.riskLevel] || data.riskLevel)}</span>
            ${data.isShopifyDetected ? `<span class="chip chip-ok">${isEn ? "Shopify Detected" : "Shopify erkannt"}</span>` : ""}
          </div>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <a href="/app?demo=1&lang=${lang}" class="btn btn-primary">${isEn ? "Fix Automatically in Shopify Admin" : "Im Shopify-Admin automatisch beheben"}</a>
        </div>
      </div>

      <div class="scan-kpi-strip">
        <div class="scan-kpi">
          <div class="scan-kpi-num">${data.summary.empcoViolations}</div>
          <div class="scan-kpi-label">${isEn ? "EmpCo Green-Claim Risks" : "EmpCo Green-Claim-Risiken"}</div>
        </div>
        <div class="scan-kpi">
          <div class="scan-kpi-num">${data.summary.gpsrIssues}</div>
          <div class="scan-kpi-label">${isEn ? "GPSR Safety Gaps" : "GPSR-Lücken"}</div>
        </div>
        <div class="scan-kpi">
          <div class="scan-kpi-num">${data.summary.eudrExposedProducts}</div>
          <div class="scan-kpi-label">${isEn ? "EUDR-Exposed Products" : "EUDR-betroffene Produkte"}</div>
        </div>
        <div class="scan-kpi">
          <div class="scan-kpi-num">${data.summary.batteryDppProducts}</div>
          <div class="scan-kpi-label">${isEn ? "Battery Passport 2027" : "Batteriepass 2027 Pflicht"}</div>
        </div>
      </div>

      <h3 style="font-size:15px; margin-bottom:12px;">${isEn ? `Top Findings (${data.productsAnalyzed} entries inspected)` : `Top-Risiken (${data.productsAnalyzed} geprüfte Einträge)`}</h3>
      <div class="findings-list">${findingsHtml}</div>
    `;

    resultPanel.classList.remove("hidden");
    resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-set-lang");
      if (next !== "de" && next !== "en") return;
      lang = next;
      try {
        localStorage.setItem("kredopass_lang", lang);
      } catch {
        // ignore
      }
      applyHomeI18n();
    });
  });

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (input.value.trim()) {
        runScan(input.value.trim());
      }
    });
  }

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.getAttribute("data-preset");
      input.value = preset;
      runScan(preset);
    });
  });

  if (installForm) {
    installForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const shop = (installInput.value || "").trim().toLowerCase();
      if (!shop) {
        window.location.href = `/app?demo=1&lang=${lang}`;
        return;
      }
      const normalized = shop.endsWith(".myshopify.com") ? shop : `${shop}.myshopify.com`;
      window.location.href = `/api/auth/install?shop=${encodeURIComponent(normalized)}`;
    });
  }

  applyHomeI18n();
})();
