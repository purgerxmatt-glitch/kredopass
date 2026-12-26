(function () {
  const params = new URLSearchParams(window.location.search);
  const activeShop = params.get("shop") || "";
  let state = null;
  let currentTab = "overview";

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
    if (!res.ok) throw new Error(data.error || "Anfrage fehlgeschlagen");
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
    const map = {
      compliant: ["chip-ok", "Konform"],
      clean: ["chip-ok", "Sauber"],
      ready: ["chip-ok", "Bereit"],
      not_applicable: ["chip-neutral", "N/A"],
      incomplete: ["chip-warn", "Unvollständig"],
      risk: ["chip-warn", "Risiko"],
      missing_dds: ["chip-warn", "DDS fehlt"],
      action_required: ["chip-danger", "Pflicht offen"],
      missing: ["chip-danger", "Fehlt"],
      critical: ["chip-danger", "Kritisch"],
    };
    const [cls, label] = map[val] || ["chip-neutral", val || "—"];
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
    if (!state) return;

    const { shop, metrics, products, findings, evidence, supplierLinks, auditVerification, recentAuditLogs, plans, systemStatus } = state;

    document.getElementById("sidebar-shop-name").textContent = shop.shop_name || shop.shop_domain;
    document.getElementById("nav-score-badge").textContent = `${metrics.overallScore}/100`;
    document.getElementById("nav-findings-badge").textContent = String(metrics.openFindingsCount);
    document.getElementById("nav-evidence-badge").textContent = String(metrics.pendingEvidenceCount);
    document.getElementById("nav-passports-badge").textContent = String(products.length);
    document.getElementById("nav-plan-badge").textContent = String(shop.plan_tier).toUpperCase();
    document.getElementById("sidebar-chain-status").textContent = auditVerification.chainValid
      ? `SHA-256 Chain OK (${auditVerification.totalEntries})`
      : "SHA-256 Warnung";

    const auditDownloadBtn = document.getElementById("btn-download-audit");
    auditDownloadBtn.href = apiUrl("/api/app/audit-export.zip");

    const demoBanner = document.getElementById("demo-banner");
    if (state.isDemo) demoBanner.classList.remove("hidden");
    else demoBanner.classList.add("hidden");

    // Neutral Shopify-Rule-1.3-compliant feedback banner (shown only after a real value moment)
    const reviewBanner = document.getElementById("review-prompt-banner");
    const reviewDismissKey = `kp_review_dismissed_${shop.shop_domain}`;
    const dismissed = localStorage.getItem(reviewDismissKey) === "1";
    if (state.reviewPrompt?.eligible && !dismissed) {
      document.getElementById("btn-leave-review").href = state.reviewPrompt.reviewUrl;
      reviewBanner.classList.remove("hidden");
    } else {
      reviewBanner.classList.add("hidden");
    }
    document.getElementById("btn-dismiss-review").onclick = () => {
      localStorage.setItem(reviewDismissKey, "1");
      reviewBanner.classList.add("hidden");
    };

    // 1. Overview KPIs
    const scoreColor =
      metrics.overallScore < 55 ? "score-low" : metrics.overallScore < 85 ? "score-mid" : "score-high";
    document.getElementById("overview-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Compliance-Score</div>
        <div class="kpi-value ${scoreColor}">${metrics.overallScore} <span style="font-size:15px;color:var(--ink-muted);font-weight:500;">/ 100</span></div>
        <div class="kpi-sub">${metrics.totalProducts} gescannte Produkte</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">EmpCo Abmahnrisiken</div>
        <div class="kpi-value" style="color:${metrics.empcoOpenCount > 0 ? "var(--danger)" : "var(--ok)"}">${metrics.empcoOpenCount}</div>
        <div class="kpi-sub">EU-RL 2024/825 aktiv seit 09/2026</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">GPSR &amp; EUDR Lücken</div>
        <div class="kpi-value" style="color:${metrics.gpsrOpenCount + metrics.eudrOpenCount > 0 ? "var(--warn)" : "var(--ok)"}">${metrics.gpsrOpenCount + metrics.eudrOpenCount}</div>
        <div class="kpi-sub">${metrics.gpsrOpenCount} GPSR · ${metrics.eudrOpenCount} EUDR (Frist 06/2027)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Dokumenten-Agent Queue</div>
        <div class="kpi-value">${metrics.pendingEvidenceCount}</div>
        <div class="kpi-sub">${metrics.approvedEvidenceCount} freigegebene Nachweise</div>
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
          <a href="/p/${encodeURIComponent(p.passport_slug)}" target="_blank" rel="noopener" class="btn btn-quiet btn-sm">Pass öffnen</a>
        </td>
      </tr>`
      )
      .join("");

    // 3. Audit Log Table
    const chainPill = document.getElementById("audit-chain-pill");
    chainPill.textContent = auditVerification.chainValid
      ? `SHA-256 Chain verifiziert (${auditVerification.totalEntries} Einträge)`
      : "Chain-Fehler erkannt";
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
    document.getElementById("ev-product-select").innerHTML = `<option value="">Automatisch anhand PDF zuordnen</option>${prodOptions}`;
    document.getElementById("ml-product-select").innerHTML = prodOptions;

    document.getElementById("supplier-links-list").innerHTML =
      supplierLinks.length === 0
        ? `<p class="muted" style="font-size:13px;">Noch keine Magic-Links erstellt.</p>`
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
            <a href="/supplier/${encodeURIComponent(l.token)}" target="_blank" rel="noopener" class="btn btn-quiet btn-sm">Portal öffnen</a>
            <button type="button" class="btn btn-quiet btn-sm" data-copy="${esc(l.portalUrl)}">Link kopieren</button>
          </div>
        </div>`
            )
            .join("");

    document.getElementById("evidence-list").innerHTML =
      evidence.length === 0
        ? `<p class="muted">Noch keine Nachweise hochgeladen.</p>`
        : evidence
            .map((e) => {
              const ext = e.extracted || {};
              const statusBadge =
                e.status === "approved"
                  ? `<span class="chip chip-ok">Freigegeben &amp; synchronisiert</span>`
                  : e.status === "rejected"
                    ? `<span class="chip chip-danger">Abgelehnt</span>`
                    : `<span class="chip chip-warn">Wartet auf 1-Klick-Freigabe</span>`;
              const extractedFields = [
                ext.manufacturerName && `Hersteller: ${ext.manufacturerName}`,
                ext.euResponsiblePerson && `EU-VP: ${ext.euResponsiblePerson}`,
                ext.eudrDdsReference && `EUDR DDS: ${ext.eudrDdsReference}`,
                ext.eudrOriginCountry && `Herkunft: ${ext.eudrOriginCountry}`,
                ext.expiresAt && `Gültig bis: ${ext.expiresAt}`,
                Array.isArray(ext.certifications) && ext.certifications.length > 0
                  ? `Zertifikate: ${ext.certifications.join(", ")}`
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
                <span class="muted" style="font-size:13px;">(${esc(e.supplier_name)} · Quelle: ${esc(e.source)})</span>
              </div>
              <code>SHA-256: ${esc(String(e.sha256_hash).slice(0, 16))}…</code>
            </div>
            <p class="finding-desc">${esc(extractedFields || "Strukturierte Daten extrahiert – bereit zur Prüfung.")}</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
              ${
                e.status === "pending_review"
                  ? `<button type="button" class="btn btn-primary btn-sm" data-approve-ev="${esc(e.id)}">1-Klick Freigeben &amp; in Produkte übernehmen</button>
                     <button type="button" class="btn btn-danger-outline btn-sm" data-reject-ev="${esc(e.id)}">Ablehnen</button>`
                  : `<span class="muted" style="font-size:12.5px;">Verknüpfte Produkte: ${e.linkedProductIds.length}</span>`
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
            <a href="/p/${encodeURIComponent(p.passport_slug)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Öffnen (5 Sprachen)</a>
            <a href="/api/passports/${encodeURIComponent(p.passport_slug)}/qr.png" class="btn btn-quiet btn-sm">QR PNG</a>
            <a href="/api/passports/${encodeURIComponent(p.passport_slug)}/qr.svg" target="_blank" rel="noopener" class="btn btn-quiet btn-sm">QR SVG</a>
          </div>
        </div>
      </article>`
      )
      .join("");

    // 7. Billing & Settings View
    document.getElementById("current-plan-pill").textContent = `Aktiver Tarif: ${String(shop.plan_tier).toUpperCase()}`;
    document.getElementById("billing-plans-grid").innerHTML = plans
      .map((pl) => {
        const isCurrent = pl.tier === shop.plan_tier;
        const annualNote = pl.priceUsdAnnual > 0 ? `<div class="muted" style="font-size:12px; margin-bottom:6px;">oder $${pl.priceUsdAnnual}/Jahr · ${pl.trialDays} Tage gratis</div>` : "";
        return `
        <article class="price-card ${isCurrent ? "is-featured" : ""}">
          <div>
            <h3>${esc(pl.name)}</h3>
            <div class="price-figure">$${pl.priceUsdMonthly} <small>/ Mo</small></div>
            ${annualNote}
            <p class="muted" style="font-size:13px;">${esc(pl.taglineDe)}</p>
          </div>
          <button
            type="button"
            class="btn ${isCurrent ? "btn-secondary" : "btn-primary"} btn-sm"
            data-select-plan="${esc(pl.tier)}"
            ${isCurrent ? "disabled" : ""}
          >${isCurrent ? "Aktiver Tarif" : "In Shopify auswählen"}</button>
        </article>`;
      })
      .join("");

    document.getElementById("toggle-watcher").checked = Boolean(shop.watcher_enabled);
    document.getElementById("vault-email-display").textContent = shop.inbound_vault_email || "—";
    document.getElementById("tech-diagnostics").innerHTML = `
      <dt>Datenbank</dt><dd><code>${esc(systemStatus.database)}</code> (EU Self-Hosted)</dd>
      <dt>Shopify API</dt><dd><code>GraphQL ${esc(systemStatus.shopifyApiVersion)}</code></dd>
      <dt>Token-Sicherheit</dt><dd><span class="chip chip-ok">Expiring Offline Tokens (2027-ready)</span></dd>
      <dt>Theme Extension</dt><dd><span class="chip chip-ok">0 KB JS Liquid (BFS-konform)</span></dd>
      <dt>Dokumenten-KI</dt><dd><code>${esc(systemStatus.aiProvider)}</code> (Provider-agnostisch)</dd>
      <dt>Datenschutz &amp; Hosting</dt><dd><span class="chip chip-ok">EU (Deutschland) · Keine Endkundendaten</span></dd>
    `;

    bindDynamicButtons();
  }

  function renderFindings() {
    if (!state) return;
    const filter = document.getElementById("findings-filter-family").value;
    const approvedEvidence = state.evidence.filter((e) => e.status === "approved");
    const list = state.findings.filter((f) => filter === "all" || f.rule_family === filter);

    if (list.length === 0) {
      document.getElementById("findings-container").innerHTML = `<p class="muted">Keine Befunde in dieser Kategorie.</p>`;
      return;
    }

    document.getElementById("findings-container").innerHTML = list
      .map((f) => {
        const isOpen = f.status === "open";
        const sevChip =
          !isOpen
            ? `<span class="chip chip-ok">${f.status === "substantiated" ? "Belegt" : "Behoben"}</span>`
            : f.severity === "critical"
              ? `<span class="chip chip-danger">Kritisch</span>`
              : `<span class="chip chip-warn">Hoch</span>`;

        let actions = "";
        if (isOpen && f.rule_family === "empco") {
          actions = `
            <button type="button" class="btn btn-primary btn-sm" data-apply-rewrite="${esc(f.id)}">1-Klick sicher umformulieren</button>
            ${
              approvedEvidence.length > 0
                ? `<button type="button" class="btn btn-secondary btn-sm" data-substantiate="${esc(f.id)}" data-ev="${esc(approvedEvidence[0].id)}">Mit Zertifikat belegen</button>`
                : ""
            }`;
        } else if (f.status === "fixed" && f.previous_html) {
          actions = `<button type="button" class="btn btn-quiet btn-sm" data-undo-finding="${esc(f.id)}">Rückgängig (Undo)</button>`;
        } else if (isOpen) {
          actions = `<button type="button" class="btn btn-secondary btn-sm" data-jump-tab="agent">Per Dokumenten-Agent lösen →</button>`;
        }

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
          <p class="finding-desc">${esc(f.explanation_de)}</p>
          ${f.suggested_rewrite ? `<p class="finding-fix">Vorschlag: ${esc(f.suggested_rewrite)}</p>` : ""}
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
          showToast("EmpCo-Text sicher umformuliert & im SHA-256 Audit-Log protokolliert.");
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
          showToast("Änderung rückgängig gemacht.");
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
          showToast("Aussage rechtssicher mit freigegebenem Zertifikat verknüpft.");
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
          showToast("Nachweis freigegeben & automatisch in Produkte / Produktpass übernommen!");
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
        showToast("Nachweis abgelehnt.");
        await loadOverview();
      };
    });

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.onclick = async () => {
        await navigator.clipboard.writeText(btn.getAttribute("data-copy"));
        showToast("Lieferanten-Link in Zwischenablage kopiert.");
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
            showToast("Weiterleitung zur Shopify-Tarifauswahl…");
            window.open(res.confirmationUrl, "_top");
          } else {
            showToast(`Tarif auf ${tier.toUpperCase()} aktualisiert.`);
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
    const titles = {
      overview: "EU Compliance Übersicht",
      findings: "EmpCo Green Claims & Pflicht-Risiken",
      agent: "KI-Dokumenten-Agent & Lieferanten-Portal",
      passports: "QR-Produktpässe & 5-Jahres-Archiv",
      billing: "Tarife, Wächter & EU-Setup",
    };
    document.getElementById("page-title").textContent = titles[tab] || "KredoPass";
  }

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
    showToast("Kompletter Katalog neu gescannt.");
    await loadOverview();
  });

  document.getElementById("btn-fill-sample-eudr").addEventListener("click", () => {
    document.getElementById("ev-supplier-name").value = "AlpenRösterei GmbH";
    document.getElementById("ev-text-input").value =
      "EUDR Due Diligence Confirmation.\nManufacturer: AlpenRösterei GmbH\nAddress: Röstergasse 14, 6020 Innsbruck, Austria\nEmail: quality@alpenroesterei.example\nCommodity: Bio-Espresso Arabica (HS 0901)\nOrigin: Kolumbien (Huila, Geolocation verified deforestation-free)\nDDS Ref: EU-DDS-2026-AT-551904-3\nLot: LOT-2026-CO-88\nCertifications: EU-Bio-Siegel, Fairtrade\nValid until: 2028-12-31";
  });

  document.getElementById("evidence-upload-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btn-upload-evidence");
    btn.disabled = true;
    btn.textContent = "Agent extrahiert…";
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
      if (!res.ok) throw new Error(data.error || "Upload fehlgeschlagen");

      document.getElementById("ev-text-input").value = "";
      fileInput.value = "";
      showToast(`Agent hat ${data.filename} ausgewertet – bereit zur 1-Klick-Freigabe!`);
      await loadOverview();
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Mit Agent extrahieren";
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
      showToast(`Magic-Link erstellt: ${res.portalUrl}`);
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
    showToast(e.target.checked ? "Hintergrund-Wächter aktiviert." : "Hintergrund-Wächter pausiert.");
  });

  (async () => {
    await bootstrapEmbeddedShop();
    await loadOverview();
  })();
})();
