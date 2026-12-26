(function () {
  const parts = window.location.pathname.split("/").filter(Boolean);
  const token = parts[parts.length - 1] || "";
  const params = new URLSearchParams(window.location.search);

  function detectLang() {
    const q = (params.get("lang") || "").toLowerCase();
    if (q === "de" || q === "en") return q;
    try {
      const saved = localStorage.getItem("kredopass_lang");
      if (saved === "de" || saved === "en") return saved;
    } catch {
      // ignore
    }
    const nav = String(navigator.language || "en").toLowerCase();
    return nav.startsWith("de") ? "de" : "en";
  }

  let lang = detectLang();
  let loadedData = null;

  const I18N = {
    de: {
      brand_sub: "KredoPass Lieferanten-Portal",
      trust_badge: "DSGVO EU-Upload · SHA-256 protokolliert",
      loading_msg: "Lade Lieferanten-Anfrage…",
      invalid_title: "Link nicht gültig",
      eyebrow: "Compliance-Nachweisanforderung (GPSR / EUDR / DPP)",
      form_title: "Pflichtdaten &amp; Zertifikat übermitteln",
      lbl_mfg: "Herstellername (GPSR Art. 9)",
      lbl_email: "Elektronische Kontaktadresse / E-Mail",
      lbl_addr: "Vollständige Postanschrift des Herstellers",
      lbl_eu_rp: "EU-Verantwortliche Person (zwingend bei Hersteller außerhalb der EU)",
      lbl_dds: "EUDR DDS-Referenznummer (falls relevant)",
      lbl_origin: "Herkunftsland / Charge",
      lbl_safety: "Warn- &amp; Sicherheitshinweise",
      lbl_file: "Nachweis-PDF anhängen (Zertifikat, CE-Erklärung, EUDR-Beleg — optional)",
      btn_submit: "Verbindlich übermitteln",
      btn_submitting: "Übermittelt…",
      success_badge: "Erfolgreich übermittelt",
      success_title: "Vielen Dank! Ihre Nachweise wurden sicher archiviert.",
      headline: (shop) => `Nachweis-Anfrage von ${shop}`,
      subtitle: (sup, docs) => `Lieferant: ${sup} · Angefordert: ${docs}`,
      hash_prefix: "SHA-256 Nachweis-Prüfsumme",
      err_invalid: "Link ungültig.",
      err_submit: "Fehler bei der Übermittlung.",
      footer_cta:
        'Bereitgestellt über <strong>KredoPass</strong> (EU-Hosting, DSGVO &amp; nDSG) · Verkaufen Sie selbst Produkte in der EU? <a href="/gpsr-shopify-app">Kostenloser 30-Sekunden-Check für Ihren Online-Shop →</a>',
    },
    en: {
      brand_sub: "KredoPass Supplier Portal",
      trust_badge: "GDPR EU Upload · SHA-256 Logged",
      loading_msg: "Loading compliance request…",
      invalid_title: "Invalid or Expired Link",
      eyebrow: "EU Compliance Evidence Request (GPSR / EUDR / DPP)",
      form_title: "Submit Mandatory Product Data &amp; Certificate",
      lbl_mfg: "Manufacturer Name (GPSR Art. 9)",
      lbl_email: "Electronic Contact / Email",
      lbl_addr: "Full Manufacturer Postal Address",
      lbl_eu_rp: "EU Responsible Person (mandatory for non-EU manufacturers)",
      lbl_dds: "EUDR DDS Reference Number (if applicable)",
      lbl_origin: "Country of Origin / Batch or Lot",
      lbl_safety: "Safety &amp; Warning Information",
      lbl_file: "Attach Compliance PDF (Certificate, CE Declaration, EUDR Proof — optional)",
      btn_submit: "Submit Compliance Data",
      btn_submitting: "Submitting…",
      success_badge: "Successfully Submitted",
      success_title: "Thank you! Your compliance evidence has been securely archived.",
      headline: (shop) => `Compliance Request from ${shop}`,
      subtitle: (sup, docs) => `Supplier: ${sup} · Requested: ${docs}`,
      hash_prefix: "SHA-256 Evidence Checksum",
      err_invalid: "Invalid or expired supplier link.",
      err_submit: "Submission failed.",
      footer_cta:
        'Powered by <strong>KredoPass</strong> (EU Hosting, GDPR &amp; Swiss FADP) · Selling products into the EU? <a href="/en/shopify-eu-compliance">Free 30-Second EU Compliance Check →</a>',
    },
  };

  function tr(key) {
    return I18N[lang][key] ?? I18N.de[key] ?? key;
  }

  function applyI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = tr(el.getAttribute("data-i18n"));
      if (typeof val === "string") el.innerHTML = val;
    });
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-lang") === lang);
    });
    if (loadedData) {
      document.getElementById("sup-headline").textContent = tr("headline")(loadedData.shopName);
      document.getElementById("sup-subtitle").textContent = tr("subtitle")(
        loadedData.supplierName,
        (loadedData.requiredDocs || []).join(", ")
      );
    }
  }

  const loadingEl = document.getElementById("supplier-loading");
  const errorEl = document.getElementById("supplier-error");
  const errorMsg = document.getElementById("supplier-error-msg");
  const contentEl = document.getElementById("supplier-content");
  const formEl = document.getElementById("supplier-submit-form");
  const formCard = document.getElementById("supplier-form-card");
  const successCard = document.getElementById("supplier-success-card");

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  async function init() {
    applyI18n();
    try {
      const res = await fetch(`/api/supplier/${encodeURIComponent(token)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr("err_invalid"));

      loadedData = data;
      loadingEl.classList.add("hidden");
      contentEl.classList.remove("hidden");
      applyI18n();

      document.getElementById("f-mfg-name").value = data.supplierName || "";
      document.getElementById("sup-products-chips").innerHTML = (data.products || [])
        .map((p) => `<span class="chip chip-neutral">${esc(p.title)} (${esc(p.sku || "SKU")})</span>`)
        .join("");
    } catch (err) {
      loadingEl.classList.add("hidden");
      errorMsg.textContent = err.message;
      errorEl.classList.remove("hidden");
    }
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
      applyI18n();
    });
  });

  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btn-sup-submit");
    btn.disabled = true;
    btn.textContent = tr("btn_submitting");

    try {
      const fd = new FormData(formEl);
      const res = await fetch(`/api/supplier/${encodeURIComponent(token)}/submit`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr("err_submit"));

      formCard.classList.add("hidden");
      successCard.classList.remove("hidden");
      document.getElementById("sup-success-msg").textContent =
        lang === "en"
          ? "Your compliance records have been safely submitted and SHA-256 logged for merchant review."
          : data.message;
      document.getElementById("sup-success-hash").textContent = `${tr("hash_prefix")}: ${data.sha256}`;
    } catch (err) {
      alert(err.message);
      btn.disabled = false;
      btn.textContent = tr("btn_submit");
    }
  });

  init();
})();
