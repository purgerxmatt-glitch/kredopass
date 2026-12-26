(function () {
  const params = new URLSearchParams(window.location.search);
  const activeShop = params.get("shop") || "";
  let state = null;
  let currentTab = "overview";

  function detectInitialLang() {
    const qLang = (params.get("lang") || "").toLowerCase();
    if (qLang === "de" || qLang === "en") return qLang;
    try {
      const saved = localStorage.getItem("kredopass_lang");
      if (saved === "de" || saved === "en") return saved;
    } catch {
      // Ignore restricted iframe storage
    }
    const shopifyLocale = (params.get("locale") || "").toLowerCase();
    if (shopifyLocale) return shopifyLocale.startsWith("de") ? "de" : "en";
    const navLang = String(navigator.language || "en").toLowerCase();
    return navLang.startsWith("de") ? "de" : "en";
  }

  let lang = detectInitialLang();

  const I18N = {
    de: {
      loading: "Wird geladen…",
      nav_overview: "Übersicht",
      nav_findings: "EmpCo & Risiken",
      nav_agent: "Dokumenten-Agent",
      nav_passports: "QR-Produktpässe",
      nav_billing: "Tarife & Setup",
      back_scanner: "Zum 30s Web-Scanner",
      demo_banner_text:
        "<strong>Interaktive Demo-Sandbox:</strong> Alle Aktionen (1-Klick EmpCo-Fix, PDF-Agent, Lieferanten-Link, QR-Pass &amp; SHA-256 Audit-ZIP) funktionieren live.",
      demo_portal_btn: "Lieferanten-Portal testen",
      review_banner_text:
        "Hilft dir KredoPass im Alltag? Wenn du 30 Sekunden Zeit hast, freuen wir uns über dein ehrliches Feedback im Shopify App Store.",
      review_btn: "Ehrliches Feedback geben",
      dismiss_btn: "Ausblenden",
      page_subtitle: "EmpCo (2024/825) · GPSR (2023/988) · EUDR (2027) · EU-Batteriepass (18.02.2027)",
      rescan_btn: "Katalog neu scannen",
      audit_zip_btn: "SHA-256 Audit-ZIP laden",
      catalog_status_title: "Katalog-Status (schlimmste Risiken zuerst)",
      catalog_status_hint: "Klick auf Produktpass öffnet die öffentliche QR-Seite",
      th_product: "Produkt",
      th_score: "Score",
      th_dpp: "DPP / Akku",
      th_action: "Aktion",
      audit_log_title: "Kryptografisches Audit-Protokoll (SHA-256 Hash-Chain)",
      th_time: "Zeitpunkt (UTC)",
      th_audit_action: "Aktion",
      th_actor: "Akteur",
      findings_title: "Erkannte Abmahn- & Pflicht-Risiken",
      filter_all: "Alle Regelwerke",
      filter_empco: "EmpCo Green Claims",
      filter_gpsr: "GPSR Produktsicherheit",
      filter_eudr: "EUDR Entwaldung",
      filter_dpp: "DPP / Batteriepass",
      upload_title: "Lieferanten-PDF / Nachweis hochladen",
      upload_desc:
        "Lade ein Lieferanten-PDF (Zertifikat, EUDR-Bestätigung, Datenblatt) hoch oder füge Text ein. Der Agent extrahiert Hersteller, DDS-Nummer & Ablaufdatum und ordnet passende Produkte automatisch zu.",
      label_supplier: "Lieferant / Hersteller (optional)",
      label_target_prod: "Ziel-Produkt (leer lassen für Auto-Matching)",
      label_file: "PDF / Dokument hochladen",
      label_text: "Oder Nachweis-Text direkt einfügen (schneller Test)",
      btn_extract: "Mit Agent extrahieren",
      btn_extracting: "Agent extrahiert…",
      btn_sample_eudr: "Beispiel-EUDR-Text füllen",
      magic_title: "Lieferanten-Magic-Link (ohne Login)",
      magic_desc:
        "Sende deinem Lieferanten einen einmaligen Upload-Link. Der Lieferant trägt Hersteller, EU-Verantwortlichen & EUDR-DDS-Nummer direkt ein – ohne Shopify-Zugang.",
      label_ml_name: "Lieferantenname",
      label_ml_email: "E-Mail (optional zur Doku)",
      label_ml_prod: "Betroffenes Produkt",
      btn_create_ml: "Magic-Link generieren",
      active_ml_title: "Aktive Lieferanten-Links",
      queue_title: "Prüf-Warteschlange & Archivierte Nachweise (Human-in-the-Loop)",
      queue_hint: "Freigabe synchronisiert Daten direkt in Shopify-Metafelder",
      passports_title: "Digitale Produktpässe & Druckfertige QR-Codes",
      passports_zip_btn: "Komplettes 5-Jahres-Archiv (ZIP)",
      passports_desc:
        "Jedes Produkt erhält eine öffentliche, 5-sprachige Produktpass-Seite (GS1-kompatibel) sowie einen druckfertigen SVG/PNG QR-Code für Verpackung, Etikett und Shopify-Produktseite.",
      billing_title: "KredoPass Tarife (Shopify App Pricing)",
      watcher_panel_title: "Hintergrund-Wächter & E-Mail-Vault",
      watcher_title: "Wöchentlicher + Webhook-Katalog-Wächter",
      watcher_desc: "Prüft neue/geänderte Produkte automatisch auf EmpCo-, GPSR- & EUDR-Lücken.",
      active_label: "Aktiv",
      vault_email_label: "Persönliche E-Mail-Weiterleitungsadresse (PDF-Inbox)",
      vault_email_hint:
        "Leite Lieferanten-Mails mit PDF-Zertifikaten einfach an diese Adresse weiter – der Dokumenten-Agent extrahiert sie automatisch.",
      tech_status_title: "Shopify 2026/2027 & EU Technik-Status",
      tab_titles: {
        overview: "EU Compliance Übersicht",
        findings: "EmpCo Green Claims & Pflicht-Risiken",
        agent: "KI-Dokumenten-Agent & Lieferanten-Portal",
        passports: "QR-Produktpässe & 5-Jahres-Archiv",
        billing: "Tarife, Wächter & EU-Setup",
      },
      chips: {
        compliant: "Konform",
        clean: "Sauber",
        ready: "Bereit",
        not_applicable: "N/A",
        incomplete: "Unvollständig",
        risk: "Risiko",
        missing_dds: "DDS fehlt",
        action_required: "Pflicht offen",
        missing: "Fehlt",
        critical: "Kritisch",
        high: "Hoch",
        fixed: "Behoben",
        substantiated: "Belegt",
      },
      kpi_score: "Compliance-Score",
      kpi_scanned: (n) => `${n} gescannte Produkte`,
      kpi_empco: "EmpCo Abmahnrisiken",
      kpi_empco_sub: "EU-RL 2024/825 aktiv seit 09/2026",
      kpi_gpsr_eudr: "GPSR & EUDR Lücken",
      kpi_gpsr_eudr_sub: (g, e) => `${g} GPSR · ${e} EUDR (Frist 06/2027)`,
      kpi_queue: "Dokumenten-Agent Queue",
      kpi_queue_sub: (n) => `${n} freigegebene Nachweise`,
      open_passport: "Pass öffnen",
      open_5lang: "Öffnen (5 Sprachen)",
      chain_ok_side: (n) => `SHA-256 Chain OK (${n})`,
      chain_warn_side: "SHA-256 Warnung",
      chain_ok_pill: (n) => `SHA-256 Chain verifiziert (${n} Einträge)`,
      chain_err_pill: "Chain-Fehler erkannt",
      auto_match_opt: "Automatisch anhand PDF zuordnen",
      no_ml: "Noch keine Magic-Links erstellt.",
      open_portal: "Portal öffnen",
      copy_link: "Link kopieren",
      no_evidence: "Noch keine Nachweise hochgeladen.",
      ev_approved: "Freigegeben & synchronisiert",
      ev_rejected: "Abgelehnt",
      ev_pending: "Wartet auf 1-Klick-Freigabe",
      ev_source: "Quelle",
      ev_default_desc: "Strukturierte Daten extrahiert – bereit zur Prüfung.",
      ev_approve_btn: "1-Klick Freigeben & in Produkte übernehmen",
      ev_reject_btn: "Ablehnen",
      ev_linked: (n) => `Verknüpfte Produkte: ${n}`,
      no_findings: "Keine Risiken in dieser Kategorie – alles sauber!",
      btn_rewrite: "1-Klick sicher umformulieren",
      btn_substantiate: "Mit Zertifikat belegen",
      btn_undo: "Rückgängig (Undo)",
      btn_solve_agent: "Per Dokumenten-Agent lösen →",
      suggestion_prefix: "Vorschlag",
      active_plan_pill: (p) => `Aktiver Tarif: ${p}`,
      per_mo: "/ Mo",
      annual_note: (yr, days) => `oder $${yr}/Jahr · ${days} Tage gratis`,
      btn_current_plan: "Aktiver Tarif",
      btn_select_plan: "In Shopify auswählen",
      diag_db: "Datenbank",
      diag_db_sub: "(EU Self-Hosted)",
      diag_api: "Shopify API",
      diag_tokens: "Token-Sicherheit",
      diag_tokens_val: "Expiring Offline Tokens (2027-ready)",
      diag_theme: "Theme Extension",
      diag_theme_val: "0 KB JS Liquid (BFS-konform)",
      diag_ai: "Dokumenten-KI",
      diag_ai_sub: "(Provider-agnostisch)",
      diag_privacy: "Datenschutz & Hosting",
      diag_privacy_val: "EU (Deutschland) · Keine Endkundendaten",
      toast_rewrite: "EmpCo-Text sicher umformuliert & im SHA-256 Audit-Log protokolliert.",
      toast_undo: "Änderung rückgängig gemacht.",
      toast_substantiated: "Aussage rechtssicher mit freigegebenem Zertifikat verknüpft.",
      toast_approved: "Nachweis freigegeben & automatisch in Produkte / Produktpass übernommen!",
      toast_rejected: "Nachweis abgelehnt.",
      toast_copied: "Lieferanten-Link in Zwischenablage kopiert.",
      toast_billing_redirect: "Weiterleitung zur Shopify-Tarifauswahl…",
      toast_plan_updated: (t) => `Tarif auf ${t} aktualisiert.`,
      toast_rescanned: "Kompletter Katalog neu gescannt.",
      toast_extracted: (f) => `Agent hat ${f} ausgewertet – bereit zur 1-Klick-Freigabe!`,
      toast_ml_created: (u) => `Magic-Link erstellt: ${u}`,
      toast_watcher_on: "Hintergrund-Wächter aktiviert.",
      toast_watcher_off: "Hintergrund-Wächter pausiert.",
      err_request: "Anfrage fehlgeschlagen",
      err_upload: "Upload fehlgeschlagen",
    },
    en: {
      loading: "Loading…",
      nav_overview: "Overview",
      nav_findings: "EmpCo & Risks",
      nav_agent: "Document Agent",
      nav_passports: "QR Passports",
      nav_billing: "Plans & Setup",
      back_scanner: "30s Web Scanner",
      demo_banner_text:
        "<strong>Interactive Demo Sandbox:</strong> All actions (1-Click EmpCo Rewrite, PDF Agent, Supplier Magic Link, QR Passport &amp; SHA-256 Audit ZIP) work live.",
      demo_portal_btn: "Test Supplier Portal",
      review_banner_text:
        "Finding KredoPass helpful? If you have 30 seconds, we'd love your honest feedback on the Shopify App Store.",
      review_btn: "Leave Honest Feedback",
      dismiss_btn: "Dismiss",
      page_subtitle: "EmpCo (2024/825) · GPSR (2023/988) · EUDR (2027) · EU Battery Passport (Feb 18, 2027)",
      rescan_btn: "Rescan Catalog",
      audit_zip_btn: "Download SHA-256 Audit ZIP",
      catalog_status_title: "Catalog Status (Highest Risks First)",
      catalog_status_hint: "Click Open Passport to view the public 5-language QR page",
      th_product: "Product",
      th_score: "Score",
      th_dpp: "DPP / Battery",
      th_action: "Action",
      audit_log_title: "Cryptographic Audit Trail (SHA-256 Hash Chain)",
      th_time: "Timestamp (UTC)",
      th_audit_action: "Action",
      th_actor: "Actor",
      findings_title: "Detected EU Compliance Risks",
      filter_all: "All Regulations",
      filter_empco: "EmpCo Green Claims",
      filter_gpsr: "GPSR Product Safety",
      filter_eudr: "EUDR Deforestation",
      filter_dpp: "DPP / Battery Passport",
      upload_title: "Upload Supplier PDF / Evidence",
      upload_desc:
        "Upload a supplier PDF (certificate, EUDR confirmation, battery datasheet) or paste text. The agent extracts manufacturer, DDS reference & expiry date and auto-matches products.",
      label_supplier: "Supplier / Manufacturer (optional)",
      label_target_prod: "Target Product (leave empty for auto-match)",
      label_file: "Upload PDF / Document",
      label_text: "Or paste certificate text directly (quick test)",
      btn_extract: "Extract with Agent",
      btn_extracting: "Extracting…",
      btn_sample_eudr: "Fill Sample EUDR Text",
      magic_title: "Supplier Magic Link (No Login)",
      magic_desc:
        "Send a one-time upload link to your supplier. Suppliers enter manufacturer, EU Responsible Person & EUDR DDS numbers directly — no Shopify login needed.",
      label_ml_name: "Supplier Name",
      label_ml_email: "Email (optional for records)",
      label_ml_prod: "Affected Product",
      btn_create_ml: "Generate Magic Link",
      active_ml_title: "Active Supplier Links",
      queue_title: "Review Queue & Archived Evidence (Human-in-the-Loop)",
      queue_hint: "Approval syncs verified data directly into native Shopify metafields",
      passports_title: "Digital Product Passports & Print-Ready QR Codes",
      passports_zip_btn: "Download 5-Year Audit Archive (ZIP)",
      passports_desc:
        "Every product receives a public 5-language passport page (GS1-compatible) plus print-ready SVG/PNG QR codes for packaging, labels, and your Shopify product page.",
      billing_title: "KredoPass Plans (Shopify App Pricing)",
      watcher_panel_title: "Background Watcher & Email Vault",
      watcher_title: "Weekly + Webhook Catalog Watcher",
      watcher_desc: "Automatically checks new or updated products for EmpCo, GPSR & EUDR gaps.",
      active_label: "Active",
      vault_email_label: "Dedicated Email Forwarding Address (PDF Inbox)",
      vault_email_hint:
        "Forward supplier emails with PDF certificates to this address — the Document Agent extracts them automatically.",
      tech_status_title: "Shopify 2026/2027 & EU Architecture Status",
      tab_titles: {
        overview: "EU Compliance Overview",
        findings: "EmpCo Green Claims & Compliance Risks",
        agent: "Document Agent & Supplier Portal",
        passports: "QR Product Passports & 5-Year Vault",
        billing: "Plans, Watcher & EU Setup",
      },
      chips: {
        compliant: "Compliant",
        clean: "Clean",
        ready: "Ready",
        not_applicable: "N/A",
        incomplete: "Incomplete",
        risk: "Risk",
        missing_dds: "Missing DDS",
        action_required: "Action Needed",
        missing: "Missing",
        critical: "Critical",
        high: "High",
        fixed: "Fixed",
        substantiated: "Substantiated",
      },
      kpi_score: "Compliance Score",
      kpi_scanned: (n) => `${n} products scanned`,
      kpi_empco: "EmpCo Risk Claims",
      kpi_empco_sub: "EU Directive 2024/825 active since Sept 2026",
      kpi_gpsr_eudr: "GPSR & EUDR Gaps",
      kpi_gpsr_eudr_sub: (g, e) => `${g} GPSR · ${e} EUDR (deadline 06/2027)`,
      kpi_queue: "Document Agent Queue",
      kpi_queue_sub: (n) => `${n} approved evidence files`,
      open_passport: "Open Passport",
      open_5lang: "Open (5 Languages)",
      chain_ok_side: (n) => `SHA-256 Chain OK (${n})`,
      chain_warn_side: "SHA-256 Warning",
      chain_ok_pill: (n) => `SHA-256 Chain verified (${n} entries)`,
      chain_err_pill: "Chain integrity warning",
      auto_match_opt: "Auto-match from PDF content",
      no_ml: "No supplier Magic Links created yet.",
      open_portal: "Open Portal",
      copy_link: "Copy Link",
      no_evidence: "No evidence documents uploaded yet.",
      ev_approved: "Approved & Synced",
      ev_rejected: "Rejected",
      ev_pending: "Awaiting 1-Click Approval",
      ev_source: "Source",
      ev_default_desc: "Structured compliance data extracted — ready for review.",
      ev_approve_btn: "1-Click Approve & Sync to Products",
      ev_reject_btn: "Reject",
      ev_linked: (n) => `Linked products: ${n}`,
      no_findings: "No risks detected in this category — all clear!",
      btn_rewrite: "1-Click Safe Rewrite",
      btn_substantiate: "Substantiate with Certificate",
      btn_undo: "Undo",
      btn_solve_agent: "Resolve via Document Agent →",
      suggestion_prefix: "Suggestion",
      active_plan_pill: (p) => `Active Plan: ${p}`,
      per_mo: "/ mo",
      annual_note: (yr, days) => `or $${yr}/yr · ${days}-day free trial`,
      btn_current_plan: "Active Plan",
      btn_select_plan: "Select in Shopify",
      diag_db: "Database",
      diag_db_sub: "(EU Self-Hosted)",
      diag_api: "Shopify API",
      diag_tokens: "Token Security",
      diag_tokens_val: "Expiring Offline Tokens (2027-ready)",
      diag_theme: "Theme Extension",
      diag_theme_val: "0 KB JS Liquid (BFS-compliant)",
      diag_ai: "Document Engine",
      diag_ai_sub: "(Provider-agnostic)",
      diag_privacy: "Privacy & Hosting",
      diag_privacy_val: "EU (Germany) · Zero Customer PII",
      toast_rewrite: "EmpCo claim safely rewritten & logged in SHA-256 audit chain.",
      toast_undo: "Rewrite undone.",
      toast_substantiated: "Claim substantiated with approved supplier certificate.",
      toast_approved: "Evidence approved & synced to products / Shopify metafields!",
      toast_rejected: "Document rejected.",
      toast_copied: "Supplier Magic Link copied to clipboard.",
      toast_billing_redirect: "Redirecting to Shopify plan selection…",
      toast_plan_updated: (t) => `Plan updated to ${t}.`,
      toast_rescanned: "Full catalog rescanned.",
      toast_extracted: (f) => `Agent extracted ${f} — ready for 1-click approval!`,
      toast_ml_created: (u) => `Magic Link created: ${u}`,
      toast_watcher_on: "Background watcher enabled.",
      toast_watcher_off: "Background watcher paused.",
      err_request: "Request failed",
      err_upload: "Upload failed",
    },
  };

  function tr(key) {
    return I18N[lang][key] ?? I18N.de[key] ?? key;
  }

  function applyStaticI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = tr(key);
      if (typeof val === "string") {
        if (val.includes("<")) el.innerHTML = val;
        else el.textContent = val;
      }
    });
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-lang") === lang);
    });
    document.getElementById("page-title").textContent = tr("tab_titles")[currentTab] || "KredoPass";
  }

  function translateFindingText(f) {
    if (lang !== "en") {
      return {
        desc: f.explanation_de || "",
        suggestion: f.suggested_rewrite || "",
      };
    }
    const fam = String(f.rule_family || "").toLowerCase();
    const ref = String(f.article_ref || "");
    if (fam === "empco") {
      if (ref.includes("4c")) {
        return {
          desc: "Offset-based climate neutrality claims are strictly banned in the EU since Sept 27, 2026 under EmpCo Directive (EU) 2024/825 Annex I No. 4c.",
          suggestion: f.suggested_rewrite || "Replace with verifiable production facts (e.g. 'manufactured using renewable electricity — certificate in Product Passport').",
        };
      }
      if (ref.includes("2a")) {
        return {
          desc: "Self-made sustainability or eco badges without accredited third-party certification are per se prohibited under EmpCo Annex I No. 2a.",
          suggestion: f.suggested_rewrite || "Remove self-made eco badge or reference an accredited third-party certification.",
        };
      }
      return {
        desc: "Generic environmental claims without verifiable, publicly accessible substantiation carry legal warning risk under EmpCo Directive (EU) 2024/825.",
        suggestion: f.suggested_rewrite || "Replace with specific, verifiable material or certification details.",
      };
    }
    if (fam === "gpsr") {
      if (String(f.matched_text || "").toLowerCase().includes("eu-verantwortlich")) {
        return {
          desc: "Products from non-EU manufacturers sold to EU consumers must list an EU Responsible Person (name, postal address, electronic contact) under GPSR Art. 16 & 19.",
          suggestion: "Upload supplier GPSR certificate or send a no-login Supplier Magic Link.",
        };
      }
      return {
        desc: "Every EU product page must display manufacturer name, postal address, electronic contact, and applicable safety warnings under Regulation (EU) 2023/988 (GPSR Art. 19).",
        suggestion: "Upload a supplier PDF or share a Supplier Magic Link in Document Agent.",
      };
    }
    if (fam === "eudr") {
      return {
        desc: "Potential EUDR-regulated commodity (wood, coffee, cocoa, paper, leather, or rubber) without a linked Due Diligence Statement (DDS) reference number (Reg. EU 2023/1115).",
        suggestion: "Collect DDS reference via Supplier Magic Link or upload EUDR confirmation PDF.",
      };
    }
    if (fam === "dpp") {
      return {
        desc: "Battery / ESPR product requires structured capacity, chemistry, carbon footprint, and QR Digital Product Passport fields (EU Battery Reg. 2023/1542 — mandatory Feb 18, 2027).",
        suggestion: "Upload battery datasheet PDF in Document Agent to populate the 5-language QR Passport.",
      };
    }
    return {
      desc: f.explanation_de || "",
      suggestion: f.suggested_rewrite || "",
    };
  }

  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 3400);
  }

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function apiUrl(path) {
    if (!activeShop) return path;
    const sep = path.includes("?") ? "&" : "?";
    return `${path}${sep}shop=${encodeURIComponent(activeShop)}`;
  }

  const initialIdToken = params.get("id_token") || "";

  async function getShopifySessionToken() {
    try {
      if (window.shopify && typeof window.shopify.idToken === "function") {
        const tok = await window.shopify.idToken();
        if (tok) return tok;
      }
    } catch {
      // Fallback to URL id_token if outside Shopify Admin
    }
    return initialIdToken || "";
  }

  async function apiFetch(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const token = await getShopifySessionToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    const res = await fetch(apiUrl(path), { ...options, headers });
    const rawText = await res.text();
    let data = {};
    try {
      data = JSON.parse(rawText);
    } catch {
      data = { error: `HTTP ${res.status}: ${rawText.slice(0, 140)}` };
    }
    if (!res.ok) throw new Error(data.error || tr("err_request"));
    return data;
  }

  async function bootstrapEmbeddedShop() {
    const token = await getShopifySessionToken();
    if (!token) return;
    try {
      await apiFetch("/api/auth/session-exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      });
    } catch (err) {
      console.warn("[KredoPass] Session exchange skipped/failed:", err.message);
    }
  }

  function statusChip(val) {
    const clsMap = {
      compliant: "chip-ok",
      clean: "chip-ok",
      ready: "chip-ok",
      not_applicable: "chip-neutral",
      incomplete: "chip-warn",
      risk: "chip-warn",
      missing_dds: "chip-warn",
      action_required: "chip-danger",
      missing: "chip-danger",
      critical: "chip-danger",
    };
    const cls = clsMap[val] || "chip-neutral";
    const label = tr("chips")[val] || val || "—";
    return `<span class="chip ${cls}">${esc(label)}</span>`;
  }

  async function loadOverview() {
    try {
      state = await apiFetch("/api/app/overview");
      renderAll();
    } catch (err) {
      showToast(err.message);
    }
  }

  function renderAll() {
    applyStaticI18n();
    if (!state) return;

    const { shop, metrics, products, findings, evidence, supplierLinks, auditVerification, recentAuditLogs, plans, systemStatus } = state;

    document.getElementById("sidebar-shop-name").textContent = shop.shop_name || shop.shop_domain;
    document.getElementById("nav-score-badge").textContent = `${metrics.overallScore}/100`;
    document.getElementById("nav-findings-badge").textContent = String(metrics.openFindingsCount);
    document.getElementById("nav-evidence-badge").textContent = String(metrics.pendingEvidenceCount);
    document.getElementById("nav-passports-badge").textContent = String(products.length);
    document.getElementById("nav-plan-badge").textContent = String(shop.plan_tier).toUpperCase();
    document.getElementById("sidebar-chain-status").textContent = auditVerification.chainValid
      ? tr("chain_ok_side")(auditVerification.totalEntries)
      : tr("chain_warn_side");

    const auditDownloadBtn = document.getElementById("btn-download-audit");
    auditDownloadBtn.href = apiUrl("/api/app/audit-export.zip");

    const demoBanner = document.getElementById("demo-banner");
    if (state.isDemo) demoBanner.classList.remove("hidden");
    else demoBanner.classList.add("hidden");

    const reviewBanner = document.getElementById("review-prompt-banner");
    const reviewDismissKey = `kp_review_dismissed_${shop.shop_domain}`;
    const dismissed = (() => {
      try {
        return localStorage.getItem(reviewDismissKey) === "1";
      } catch {
        return false;
      }
    })();
    if (state.reviewPrompt?.eligible && !dismissed) {
      document.getElementById("btn-leave-review").href = state.reviewPrompt.reviewUrl;
      reviewBanner.classList.remove("hidden");
    } else {
      reviewBanner.classList.add("hidden");
    }
    document.getElementById("btn-dismiss-review").onclick = () => {
      try {
        localStorage.setItem(reviewDismissKey, "1");
      } catch {
        // ignore
      }
      reviewBanner.classList.add("hidden");
    };

    // 1. Overview KPIs
    const scoreColor =
      metrics.overallScore < 55 ? "score-low" : metrics.overallScore < 85 ? "score-mid" : "score-high";
    document.getElementById("overview-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">${esc(tr("kpi_score"))}</div>
        <div class="kpi-value ${scoreColor}">${metrics.overallScore} <span style="font-size:15px;color:var(--ink-muted);font-weight:500;">/ 100</span></div>
        <div class="kpi-sub">${esc(tr("kpi_scanned")(metrics.totalProducts))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(tr("kpi_empco"))}</div>
        <div class="kpi-value" style="color:${metrics.empcoOpenCount > 0 ? "var(--danger)" : "var(--ok)"}">${metrics.empcoOpenCount}</div>
        <div class="kpi-sub">${esc(tr("kpi_empco_sub"))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(tr("kpi_gpsr_eudr"))}</div>
        <div class="kpi-value" style="color:${metrics.gpsrOpenCount + metrics.eudrOpenCount > 0 ? "var(--warn)" : "var(--ok)"}">${metrics.gpsrOpenCount + metrics.eudrOpenCount}</div>
        <div class="kpi-sub">${esc(tr("kpi_gpsr_eudr_sub")(metrics.gpsrOpenCount, metrics.eudrOpenCount))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${esc(tr("kpi_queue"))}</div>
        <div class="kpi-value">${metrics.pendingEvidenceCount}</div>
        <div class="kpi-sub">${esc(tr("kpi_queue_sub")(metrics.approvedEvidenceCount))}</div>
      </div>
    `;

    // 2. Products Table
    document.getElementById("overview-products-tbody").innerHTML = products
      .map(
        (p) => `
      <tr>
        <td>
          <strong>${esc(p.title)}</strong>
          <div class="mono-subtle">SKU: ${esc(p.sku || "—")} · ${esc(p.vendor || "—")}</div>
        </td>
        <td><strong style="font-variant-numeric:tabular-nums;">${p.compliance_score}/100</strong></td>
        <td>${statusChip(p.empco_status)}</td>
        <td>${statusChip(p.gpsr_status)}</td>
        <td>${statusChip(p.eudr_status)}</td>
        <td>${statusChip(p.dpp_status)}</td>
        <td>
          <a href="/p/${encodeURIComponent(p.passport_slug)}?lang=${lang}" target="_blank" rel="noopener" class="btn btn-quiet btn-sm">${esc(tr("open_passport"))}</a>
        </td>
      </tr>`
      )
      .join("");

    // 3. Audit Log Table
    const chainPill = document.getElementById("audit-chain-pill");
    chainPill.textContent = auditVerification.chainValid
      ? tr("chain_ok_pill")(auditVerification.totalEntries)
      : tr("chain_err_pill");
    chainPill.className = auditVerification.chainValid ? "chip chip-ok" : "chip chip-danger";

    document.getElementById("audit-log-tbody").innerHTML = recentAuditLogs
      .map(
        (log) => `
      <tr>
        <td><code>${esc(String(log.created_at).replace("T", " ").slice(0, 19))}</code></td>
        <td><strong>${esc(log.action)}</strong></td>
        <td>${esc(log.actor)}</td>
        <td><code>${esc(String(log.entry_hash).slice(0, 20))}…</code></td>
      </tr>`
      )
      .join("");

    // 4. Findings View
    renderFindings();

    // 5. Agent & Evidence View
    document.getElementById("ai-engine-badge").textContent = `Engine: ${systemStatus.aiProvider}`;
    const prodOptions = products.map((p) => `<option value="${esc(p.id)}">${esc(p.title)} (${esc(p.sku)})</option>`).join("");
    document.getElementById("ev-product-select").innerHTML = `<option value="">${esc(tr("auto_match_opt"))}</option>${prodOptions}`;
    document.getElementById("ml-product-select").innerHTML = prodOptions;

    document.getElementById("supplier-links-list").innerHTML =
      supplierLinks.length === 0
        ? `<p class="muted" style="font-size:13px;">${esc(tr("no_ml"))}</p>`
        : supplierLinks
            .map(
              (l) => `
        <div class="finding-row" style="padding:10px 12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong>${esc(l.supplier_name)}</strong>
            <span class="chip ${l.status === "submitted" ? "chip-ok" : "chip-warn"}">${esc(l.status)}</span>
          </div>
          <div class="mono-subtle" style="word-break:break-all; margin:6px 0;">${esc(l.portalUrl)}</div>
          <div style="display:flex; gap:8px;">
            <a href="/supplier/${encodeURIComponent(l.token)}" target="_blank" rel="noopener" class="btn btn-quiet btn-sm">${esc(tr("open_portal"))}</a>
            <button type="button" class="btn btn-quiet btn-sm" data-copy="${esc(l.portalUrl)}">${esc(tr("copy_link"))}</button>
          </div>
        </div>`
            )
            .join("");

    document.getElementById("evidence-list").innerHTML =
      evidence.length === 0
        ? `<p class="muted">${esc(tr("no_evidence"))}</p>`
        : evidence
            .map((e) => {
              const ext = e.extracted || {};
              const statusBadge =
                e.status === "approved"
                  ? `<span class="chip chip-ok">${esc(tr("ev_approved"))}</span>`
                  : e.status === "rejected"
                    ? `<span class="chip chip-danger">${esc(tr("ev_rejected"))}</span>`
                    : `<span class="chip chip-warn">${esc(tr("ev_pending"))}</span>`;
              const extractedFields = [
                ext.manufacturerName && `${lang === "en" ? "Manufacturer" : "Hersteller"}: ${ext.manufacturerName}`,
                ext.euResponsiblePerson && `${lang === "en" ? "EU RP" : "EU-VP"}: ${ext.euResponsiblePerson}`,
                ext.eudrDdsReference && `EUDR DDS: ${ext.eudrDdsReference}`,
                ext.eudrOriginCountry && `${lang === "en" ? "Origin" : "Herkunft"}: ${ext.eudrOriginCountry}`,
                ext.expiresAt && `${lang === "en" ? "Valid until" : "Gültig bis"}: ${ext.expiresAt}`,
                Array.isArray(ext.certifications) && ext.certifications.length > 0
                  ? `${lang === "en" ? "Certificates" : "Zertifikate"}: ${ext.certifications.join(", ")}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ");

              return `
          <article class="finding-row">
            <div class="finding-row-top">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                ${statusBadge}
                <strong>${esc(e.filename)}</strong>
                <span class="muted" style="font-size:13px;">(${esc(e.supplier_name)} · ${esc(tr("ev_source"))}: ${esc(e.source)})</span>
              </div>
              <code>SHA-256: ${esc(String(e.sha256_hash).slice(0, 16))}…</code>
            </div>
            <p class="finding-desc">${esc(extractedFields || tr("ev_default_desc"))}</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
              ${
                e.status === "pending_review"
                  ? `<button type="button" class="btn btn-primary btn-sm" data-approve-ev="${esc(e.id)}">${esc(tr("ev_approve_btn"))}</button>
                     <button type="button" class="btn btn-danger-outline btn-sm" data-reject-ev="${esc(e.id)}">${esc(tr("ev_reject_btn"))}</button>`
                  : `<span class="muted" style="font-size:12.5px;">${esc(tr("ev_linked")(e.linkedProductIds.length))}</span>`
              }
            </div>
          </article>`;
            })
            .join("");

    // 6. Passports Grid
    document.getElementById("passports-grid").innerHTML = products
      .map(
        (p) => `
      <article class="passport-admin-card">
        <img src="/api/passports/${encodeURIComponent(p.passport_slug)}/qr.svg" alt="QR ${esc(p.title)}" width="96" height="96" />
        <div style="min-width:0; flex:1;">
          <strong style="display:block; margin-bottom:4px;">${esc(p.title)}</strong>
          <div class="mono-subtle" style="margin-bottom:8px;">GTIN: ${esc(p.gtin || "—")} · /p/${esc(p.passport_slug)}</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
            ${statusChip(p.gpsr_status)}
            ${p.eudr?.applicable ? statusChip(p.eudr_status) : ""}
            ${p.dpp?.applicable ? statusChip(p.dpp_status) : ""}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <a href="/p/${encodeURIComponent(p.passport_slug)}?lang=${lang}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">${esc(tr("open_5lang"))}</a>
            <a href="/api/passports/${encodeURIComponent(p.passport_slug)}/qr.png" class="btn btn-quiet btn-sm">QR PNG</a>
            <a href="/api/passports/${encodeURIComponent(p.passport_slug)}/qr.svg" target="_blank" rel="noopener" class="btn btn-quiet btn-sm">QR SVG</a>
          </div>
        </div>
      </article>`
      )
      .join("");

    // 7. Billing & Settings View
    document.getElementById("current-plan-pill").textContent = tr("active_plan_pill")(String(shop.plan_tier).toUpperCase());
    document.getElementById("billing-plans-grid").innerHTML = plans
      .map((pl) => {
        const isCurrent = pl.tier === shop.plan_tier;
        const annualNote =
          pl.priceUsdAnnual > 0
            ? `<div class="muted" style="font-size:12px; margin-bottom:6px;">${esc(tr("annual_note")(pl.priceUsdAnnual, pl.trialDays))}</div>`
            : "";
        const tagline = lang === "en" ? pl.taglineEn : pl.taglineDe;
        return `
        <article class="price-card ${isCurrent ? "is-featured" : ""}">
          <div>
            <h3>${esc(pl.name)}</h3>
            <div class="price-figure">$${pl.priceUsdMonthly} <small>${esc(tr("per_mo"))}</small></div>
            ${annualNote}
            <p class="muted" style="font-size:13px;">${esc(tagline)}</p>
          </div>
          <button
            type="button"
            class="btn ${isCurrent ? "btn-secondary" : "btn-primary"} btn-sm"
            data-select-plan="${esc(pl.tier)}"
            ${isCurrent ? "disabled" : ""}
          >${esc(isCurrent ? tr("btn_current_plan") : tr("btn_select_plan"))}</button>
        </article>`;
      })
      .join("");

    document.getElementById("toggle-watcher").checked = Boolean(shop.watcher_enabled);
    document.getElementById("vault-email-display").textContent = shop.inbound_vault_email || "—";
    document.getElementById("tech-diagnostics").innerHTML = `
      <dt>${esc(tr("diag_db"))}</dt><dd><code>${esc(systemStatus.database)}</code> ${esc(tr("diag_db_sub"))}</dd>
      <dt>${esc(tr("diag_api"))}</dt><dd><code>GraphQL ${esc(systemStatus.shopifyApiVersion)}</code></dd>
      <dt>${esc(tr("diag_tokens"))}</dt><dd><span class="chip chip-ok">${esc(tr("diag_tokens_val"))}</span></dd>
      <dt>${esc(tr("diag_theme"))}</dt><dd><span class="chip chip-ok">${esc(tr("diag_theme_val"))}</span></dd>
      <dt>${esc(tr("diag_ai"))}</dt><dd><code>${esc(systemStatus.aiProvider)}</code> ${esc(tr("diag_ai_sub"))}</dd>
      <dt>${esc(tr("diag_privacy"))}</dt><dd><span class="chip chip-ok">${esc(tr("diag_privacy_val"))}</span></dd>
    `;

    bindDynamicButtons();
  }

  function renderFindings() {
    if (!state) return;
    const filter = document.getElementById("findings-filter-family").value;
    const approvedEvidence = state.evidence.filter((e) => e.status === "approved");
    const list = state.findings.filter((f) => filter === "all" || f.rule_family === filter);

    const container = document.getElementById("findings-container");
    if (list.length === 0) {
      container.innerHTML = `<p class="muted">${esc(tr("no_findings"))}</p>`;
      return;
    }

    container.innerHTML = list
      .map((f) => {
        const isOpen = f.status === "open";
        const chips = tr("chips");
        const sevChip = !isOpen
          ? `<span class="chip chip-ok">${esc(f.status === "substantiated" ? chips.substantiated : chips.fixed)}</span>`
          : f.severity === "critical"
            ? `<span class="chip chip-danger">${esc(chips.critical)}</span>`
            : `<span class="chip chip-warn">${esc(chips.high)}</span>`;

        let actions = "";
        if (isOpen && f.rule_family === "empco") {
          actions = `
            <button type="button" class="btn btn-primary btn-sm" data-apply-rewrite="${esc(f.id)}">${esc(tr("btn_rewrite"))}</button>
            ${
              approvedEvidence.length > 0
                ? `<button type="button" class="btn btn-secondary btn-sm" data-substantiate="${esc(f.id)}" data-ev="${esc(approvedEvidence[0].id)}">${esc(tr("btn_substantiate"))}</button>`
                : ""
            }`;
        } else if (f.status === "fixed" && f.previous_html) {
          actions = `<button type="button" class="btn btn-quiet btn-sm" data-undo-finding="${esc(f.id)}">${esc(tr("btn_undo"))}</button>`;
        } else if (isOpen) {
          actions = `<button type="button" class="btn btn-secondary btn-sm" data-jump-tab="agent">${esc(tr("btn_solve_agent"))}</button>`;
        }

        const localized = translateFindingText(f);

        return `
        <article class="finding-row">
          <div class="finding-row-top">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              ${sevChip}
              <span class="chip chip-neutral">${esc(String(f.rule_family).toUpperCase())}</span>
              <span class="finding-quote">${esc(f.product_title)}: „${esc(f.matched_text)}“</span>
            </div>
            <span class="finding-law">${esc(f.article_ref)}</span>
          </div>
          <p class="finding-desc">${esc(localized.desc)}</p>
          ${localized.suggestion ? `<p class="finding-fix">${esc(tr("suggestion_prefix"))}: ${esc(localized.suggestion)}</p>` : ""}
          ${actions ? `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">${actions}</div>` : ""}
        </article>`;
      })
      .join("");
  }

  function bindDynamicButtons() {
    document.querySelectorAll("[data-apply-rewrite]").forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-apply-rewrite");
        btn.disabled = true;
        try {
          await apiFetch(`/api/app/findings/${encodeURIComponent(id)}/apply-rewrite`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          });
          showToast(tr("toast_rewrite"));
          await loadOverview();
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      };
    });

    document.querySelectorAll("[data-undo-finding]").forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-undo-finding");
        try {
          await apiFetch(`/api/app/findings/${encodeURIComponent(id)}/undo`, { method: "POST" });
          showToast(tr("toast_undo"));
          await loadOverview();
        } catch (err) {
          showToast(err.message);
        }
      };
    });

    document.querySelectorAll("[data-substantiate]").forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-substantiate");
        const evidenceId = btn.getAttribute("data-ev");
        try {
          await apiFetch(`/api/app/findings/${encodeURIComponent(id)}/substantiate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ evidenceId }),
          });
          showToast(tr("toast_substantiated"));
          await loadOverview();
        } catch (err) {
          showToast(err.message);
        }
      };
    });

    document.querySelectorAll("[data-approve-ev]").forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-approve-ev");
        btn.disabled = true;
        try {
          await apiFetch(`/api/app/evidence/${encodeURIComponent(id)}/approve`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          });
          showToast(tr("toast_approved"));
          await loadOverview();
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      };
    });

    document.querySelectorAll("[data-reject-ev]").forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-reject-ev");
        await apiFetch(`/api/app/evidence/${encodeURIComponent(id)}/reject`, { method: "POST" });
        showToast(tr("toast_rejected"));
        await loadOverview();
      };
    });

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.onclick = async () => {
        await navigator.clipboard.writeText(btn.getAttribute("data-copy"));
        showToast(tr("toast_copied"));
      };
    });

    document.querySelectorAll("[data-jump-tab]").forEach((btn) => {
      btn.onclick = () => switchTab(btn.getAttribute("data-jump-tab"));
    });

    document.querySelectorAll("[data-select-plan]").forEach((btn) => {
      btn.onclick = async () => {
        const tier = btn.getAttribute("data-select-plan");
        btn.disabled = true;
        try {
          const res = await apiFetch("/api/billing/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ shop: state.shop.shop_domain, tier }),
          });
          if (res.confirmationUrl && (!state.isDemo || res.managedPricing)) {
            showToast(tr("toast_billing_redirect"));
            window.open(res.confirmationUrl, "_top");
          } else {
            showToast(tr("toast_plan_updated")(tier.toUpperCase()));
            await loadOverview();
          }
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      };
    });
  }

  function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll(".admin-nav-btn").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-tab") === tab);
    });
    document.querySelectorAll(".tab-view").forEach((v) => {
      v.classList.toggle("hidden", v.id !== `tab-${tab}`);
    });
    document.getElementById("page-title").textContent = tr("tab_titles")[tab] || "KredoPass";
  }

  // Wire flag language switcher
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
      renderAll();
      apiFetch("/api/app/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: lang }),
      }).catch(() => {});
    });
  });

  // Wire static controls
  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
  });

  document.getElementById("findings-filter-family").addEventListener("change", () => {
    renderFindings();
    bindDynamicButtons();
  });

  document.getElementById("btn-rescan-catalog").addEventListener("click", async () => {
    await apiFetch("/api/app/rescan", { method: "POST" });
    showToast(tr("toast_rescanned"));
    await loadOverview();
  });

  document.getElementById("btn-fill-sample-eudr").addEventListener("click", () => {
    document.getElementById("ev-supplier-name").value = "AlpenRösterei GmbH";
    document.getElementById("ev-text-input").value =
      "EUDR Due Diligence Confirmation.\nManufacturer: AlpenRösterei GmbH\nAddress: Röstergasse 14, 6020 Innsbruck, Austria\nEmail: quality@alpenroesterei.example\nCommodity: Bio-Espresso Arabica (HS 0901)\nOrigin: Colombia (Huila, Geolocation verified deforestation-free)\nDDS Ref: EU-DDS-2026-AT-551904-3\nLot: LOT-2026-CO-88\nCertifications: EU-Bio-Siegel, Fairtrade\nValid until: 2028-12-31";
  });

  document.getElementById("evidence-upload-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btn-upload-evidence");
    btn.disabled = true;
    btn.textContent = tr("btn_extracting");
    try {
      const fd = new FormData();
      const fileInput = document.getElementById("ev-file-input");
      if (fileInput.files && fileInput.files[0]) {
        fd.append("file", fileInput.files[0]);
      }
      fd.append("supplierName", document.getElementById("ev-supplier-name").value);
      fd.append("linkedProductId", document.getElementById("ev-product-select").value);
      fd.append("pastedText", document.getElementById("ev-text-input").value);

      const uploadHeaders = {};
      const sessionTok = await getShopifySessionToken();
      if (sessionTok) uploadHeaders.Authorization = `Bearer ${sessionTok}`;
      const res = await fetch(apiUrl("/api/app/evidence/upload"), {
        method: "POST",
        headers: uploadHeaders,
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr("err_upload"));

      document.getElementById("ev-text-input").value = "";
      fileInput.value = "";
      showToast(tr("toast_extracted")(data.filename));
      await loadOverview();
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = tr("btn_extract");
    }
  });

  document.getElementById("magic-link-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch("/api/app/supplier-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierName: document.getElementById("ml-supplier-name").value,
          supplierEmail: document.getElementById("ml-supplier-email").value,
          productIds: [document.getElementById("ml-product-select").value],
        }),
      });
      document.getElementById("ml-supplier-name").value = "";
      document.getElementById("ml-supplier-email").value = "";
      showToast(tr("toast_ml_created")(res.portalUrl));
      await loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("toggle-watcher").addEventListener("change", async (e) => {
    await apiFetch("/api/app/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ watcherEnabled: e.target.checked }),
    });
    showToast(e.target.checked ? tr("toast_watcher_on") : tr("toast_watcher_off"));
  });

  applyStaticI18n();
  (async () => {
    await bootstrapEmbeddedShop();
    await loadOverview();
  })();
})();
