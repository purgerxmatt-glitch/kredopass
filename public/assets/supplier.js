(function () {
  const parts = window.location.pathname.split("/").filter(Boolean);
  const token = parts[parts.length - 1] || "";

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
    try {
      const res = await fetch(`/api/supplier/${encodeURIComponent(token)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Link ungültig.");

      loadingEl.classList.add("hidden");
      contentEl.classList.remove("hidden");

      document.getElementById("sup-headline").textContent = `Nachweis-Anfrage von ${data.shopName}`;
      document.getElementById("sup-subtitle").textContent =
        `Lieferant: ${data.supplierName} · Angefordert: ${(data.requiredDocs || []).join(", ")}`;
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

  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btn-sup-submit");
    btn.disabled = true;
    btn.textContent = "Übermittelt…";

    try {
      const fd = new FormData(formEl);
      const res = await fetch(`/api/supplier/${encodeURIComponent(token)}/submit`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Fehler bei der Übermittlung.");

      formCard.classList.add("hidden");
      successCard.classList.remove("hidden");
      document.getElementById("sup-success-msg").textContent = data.message;
      document.getElementById("sup-success-hash").textContent = `SHA-256 Nachweis-Prüfsumme: ${data.sha256}`;
    } catch (err) {
      alert(err.message);
      btn.disabled = false;
      btn.textContent = "Verbindlich übermitteln";
    }
  });

  init();
})();
