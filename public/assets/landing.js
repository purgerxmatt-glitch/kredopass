(function () {
  const form = document.getElementById("public-scan-form");
  const input = document.getElementById("scan-url-input");
  const submitBtn = document.getElementById("scan-submit-btn");
  const errorBox = document.getElementById("scan-error");
  const resultPanel = document.getElementById("scan-result-panel");
  const installForm = document.getElementById("shopify-install-form");
  const installInput = document.getElementById("install-shop-domain");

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
    submitBtn.textContent = "Prüft…";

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
        throw new Error(data.error || "Scan konnte nicht abgeschlossen werden.");
      }
      renderResult(data);
    } catch (err) {
      errorBox.textContent = err.message || "Fehler beim Scannen.";
      errorBox.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Shop prüfen";
    }
  }

  function renderResult(data) {
    const scoreClass =
      data.overallScore < 50 ? "score-low" : data.overallScore < 80 ? "score-mid" : "score-high";
    const riskChipClass =
      data.riskLevel === "critical"
        ? "chip-danger"
        : data.riskLevel === "high"
          ? "chip-warn"
          : "chip-ok";
    const riskLabelMap = {
      critical: "Hohes Abmahnrisiko",
      high: "Handlungsbedarf",
      medium: "Teilweise abgedeckt",
      low: "Gut aufgestellt",
    };

    const findingsHtml =
      data.topFindings.length === 0
        ? `<p class="muted">Keine kritischen EmpCo- oder GPSR-Lücken auf den geprüften öffentlichen Seiten erkannt.</p>`
        : data.topFindings
            .map((f) => {
              const sevChip =
                f.severity === "critical"
                  ? `<span class="chip chip-danger">Kritisch</span>`
                  : f.severity === "high"
                    ? `<span class="chip chip-warn">Hoch</span>`
                    : `<span class="chip chip-neutral">Hinweis</span>`;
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
                  <p class="finding-desc">${esc(f.explanationDe)}</p>
                  <p class="finding-fix">Empfohlene Lösung: ${esc(f.suggestedRewrite)}</p>
                </article>`;
            })
            .join("");

    resultPanel.innerHTML = `
      <div class="scan-result-header">
        <div>
          <p class="eyebrow-text" style="margin-bottom:4px;">
            ${data.mode === "demo_preset" ? "Demo-Branchenprüfung" : "Live-Ergebnis"} · ${esc(data.targetUrl)}
          </p>
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span class="score-badge-lg ${scoreClass}">${data.overallScore}<small>/ 100</small></span>
            <span class="chip ${riskChipClass}">${esc(riskLabelMap[data.riskLevel] || data.riskLevel)}</span>
            ${data.isShopifyDetected ? `<span class="chip chip-ok">Shopify erkannt</span>` : ""}
          </div>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <a href="/app?demo=1" class="btn btn-primary">Im Shopify-Admin automatisch beheben</a>
        </div>
      </div>

      <div class="scan-kpi-strip">
        <div class="scan-kpi">
          <div class="scan-kpi-num">${data.summary.empcoViolations}</div>
          <div class="scan-kpi-label">EmpCo Green-Claim-Risiken</div>
        </div>
        <div class="scan-kpi">
          <div class="scan-kpi-num">${data.summary.gpsrIssues}</div>
          <div class="scan-kpi-label">GPSR-Lücken</div>
        </div>
        <div class="scan-kpi">
          <div class="scan-kpi-num">${data.summary.eudrExposedProducts}</div>
          <div class="scan-kpi-label">EUDR-betroffene Produkte</div>
        </div>
        <div class="scan-kpi">
          <div class="scan-kpi-num">${data.summary.batteryDppProducts}</div>
          <div class="scan-kpi-label">Batteriepass 2027 Pflicht</div>
        </div>
      </div>

      <h3 style="font-size:15px; margin-bottom:12px;">Top-Risiken (${data.productsAnalyzed} geprüfte Einträge)</h3>
      <div class="findings-list">${findingsHtml}</div>
    `;

    resultPanel.classList.remove("hidden");
    resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (input.value.trim()) {
      runScan(input.value.trim());
    }
  });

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
        window.location.href = "/app?demo=1";
        return;
      }
      const normalized = shop.endsWith(".myshopify.com") ? shop : `${shop}.myshopify.com`;
      window.location.href = `/api/auth/install?shop=${encodeURIComponent(normalized)}`;
    });
  }
})();
