import { Router, Request, Response } from "express";
import { DbAdapter } from "../db/database.js";
import { safeJsonParse } from "../engine/complianceScanner.js";
import { config } from "../config.js";

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const LABELS: Record<string, Record<string, string>> = {
  de: {
    badge: "EU Digitaler Produktpass & Sicherheitsnachweis",
    gpsrTitle: "Produktsicherheit & Hersteller (VO (EU) 2023/988 — GPSR)",
    mfg: "Hersteller",
    addr: "Postanschrift",
    email: "Elektronischer Kontakt",
    euRp: "EU-Verantwortliche Person",
    safety: "Warn- & Sicherheitshinweise",
    dppTitle: "Material-, Produktpass- & Batteriedaten (ESPR / EU 2023/1542)",
    eudrTitle: "Herkunft & Entwaldungsfreiheit (VO (EU) 2023/1115 — EUDR)",
    proofTitle: "Verifizierte Nachweise & Zertifikate (EmpCo 2024/825)",
    noProof: "Noch keine externen Zertifikate hinterlegt.",
    integrity: "Kryptografischer Nachweis",
    disclaimer: "Bereitgestellt über KredoPass (EU-Hosting). Technische Produktdokumentation — keine Rechtsberatung.",
  },
  en: {
    badge: "EU Digital Product Passport & Safety Record",
    gpsrTitle: "Product Safety & Manufacturer (Reg. (EU) 2023/988 — GPSR)",
    mfg: "Manufacturer",
    addr: "Postal Address",
    email: "Electronic Contact",
    euRp: "EU Responsible Person",
    safety: "Safety & Warning Information",
    dppTitle: "Material, Product Passport & Battery Data (ESPR / EU 2023/1542)",
    eudrTitle: "Origin & Deforestation Due Diligence (Reg. (EU) 2023/1115 — EUDR)",
    proofTitle: "Verified Proof Documents & Certificates (EmpCo 2024/825)",
    noProof: "No external certificates published yet.",
    integrity: "Cryptographic Verification",
    disclaimer: "Hosted in the EU via KredoPass. Technical product documentation — not legal advice.",
  },
  fr: {
    badge: "Passeport Numérique Produit UE & Sécurité",
    gpsrTitle: "Sécurité des produits & Fabricant (Règl. (UE) 2023/988 — GPSR)",
    mfg: "Fabricant",
    addr: "Adresse postale",
    email: "Contact électronique",
    euRp: "Personne responsable dans l'UE",
    safety: "Avertissements et consignes de sécurité",
    dppTitle: "Matériaux, Passeport Produit & Batterie (ESPR / UE 2023/1542)",
    eudrTitle: "Origine & Zéro Déforestation (Règl. (UE) 2023/1115 — EUDR)",
    proofTitle: "Certificats et preuves vérifiés (EmpCo 2024/825)",
    noProof: "Aucun certificat externe publié pour le moment.",
    integrity: "Vérification cryptographique",
    disclaimer: "Hébergé dans l'UE via KredoPass. Documentation technique produit — ne constitue pas un avis juridique.",
  },
  it: {
    badge: "Passaporto Digitale di Prodotto UE & Sicurezza",
    gpsrTitle: "Sicurezza Prodotto & Fabbricante (Reg. (UE) 2023/988 — GPSR)",
    mfg: "Fabbricante",
    addr: "Indirizzo postale",
    email: "Contatto elettronico",
    euRp: "Persona responsabile nell'UE",
    safety: "Avvertenze e informazioni di sicurezza",
    dppTitle: "Materiali, Passaporto Prodotto & Batteria (ESPR / UE 2023/1542)",
    eudrTitle: "Origine e Due Diligence EUDR (Reg. (UE) 2023/1115)",
    proofTitle: "Certificati e prove verificate (EmpCo 2024/825)",
    noProof: "Nessun certificato esterno ancora pubblicato.",
    integrity: "Verifica crittografica",
    disclaimer: "Ospitato nell'UE tramite KredoPass. Documentazione tecnica — non costituisce consulenza legale.",
  },
  es: {
    badge: "Pasaporte Digital de Producto UE y Seguridad",
    gpsrTitle: "Seguridad del producto y fabricante (Regl. (UE) 2023/988 — GPSR)",
    mfg: "Fabricante",
    addr: "Dirección postal",
    email: "Contacto electrónico",
    euRp: "Persona responsable en la UE",
    safety: "Advertencias e información de seguridad",
    dppTitle: "Materiales, Pasaporte y Batería (ESPR / UE 2023/1542)",
    eudrTitle: "Origen y Debida Diligencia EUDR (Regl. (UE) 2023/1115)",
    proofTitle: "Certificados y pruebas verificadas (EmpCo 2024/825)",
    noProof: "Aún no se han publicado certificados externos.",
    integrity: "Verificación criptográfica",
    disclaimer: "Alojado en la UE mediante KredoPass. Documentación técnica — no constituye asesoramiento legal.",
  },
};

export function createPublicPagesRouter(db: DbAdapter): Router {
  const router = Router();

  const renderPassport = async (req: Request, res: Response) => {
    const slug = String(req.params.slug || "");
    const langRaw = String(req.query.lang || "de").toLowerCase();
    const lang = LABELS[langRaw] ? langRaw : "de";
    const t = LABELS[lang];

    const product = await db.queryOne<Record<string, unknown>>(
      `SELECT p.*, s.shop_name FROM products p
       LEFT JOIN shops s ON s.shop_domain = p.shop_domain
       WHERE p.passport_slug = $1`,
      [slug]
    );

    if (!product) {
      res.status(404).send("<h1>Produktpass nicht gefunden</h1><p>Der angeforderte QR-Produktpass existiert nicht.</p>");
      return;
    }

    const gpsr = safeJsonParse(String(product.gpsr_json || "{}"));
    const eudr = safeJsonParse(String(product.eudr_json || "{}"));
    const dpp = safeJsonParse(String(product.dpp_json || "{}"));

    const evidence = await db.query<Record<string, unknown>>(
      `SELECT filename, supplier_name, sha256_hash, expires_at FROM evidence_documents
       WHERE shop_domain = $1 AND status = 'approved' AND linked_product_ids LIKE $2`,
      [product.shop_domain, `%${product.id}%`]
    );

    const gtinLine = product.gtin ? `01/${esc(product.gtin)}/21/${esc(product.sku || product.id)}` : esc(product.sku || slug);
    const qrSvgUrl = `/api/passports/${encodeURIComponent(slug)}/qr.svg`;

    const dppEntries = Object.entries(dpp).filter(
      ([k, v]) => v && !["applicable", "category"].includes(k)
    );

    const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(product.title)} — ${esc(t.badge)} | KredoPass</title>
  <meta name="description" content="Offizieller EU Digitaler Produktpass & GPSR-Nachweis für ${esc(product.title)} (${esc(product.gtin || product.sku)})." />
  <link rel="stylesheet" href="/assets/styles.css?v=2" />
</head>
<body class="passport-body">
  <header class="passport-topbar">
    <div class="passport-topbar-inner">
      <a href="/" class="brand-mark">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>KredoPass</span>
      </a>
      <nav class="lang-switch" aria-label="Language">
        ${["de", "en", "fr", "it", "es"]
          .map(
            (l) =>
              `<a href="?lang=${l}" class="lang-link${l === lang ? " is-active" : ""}">${l.toUpperCase()}</a>`
          )
          .join("")}
      </nav>
    </div>
  </header>

  <main class="passport-shell">
    <article class="passport-hero">
      <div class="passport-hero-copy">
        <p class="eyebrow-text">${esc(t.badge)}</p>
        <h1>${esc(product.title)}</h1>
        <p class="passport-meta">
          <span><strong>Shop:</strong> ${esc(product.shop_name || product.shop_domain)}</span>
          <span><strong>SKU:</strong> ${esc(product.sku || "—")}</span>
          <span><strong>GTIN / GS1:</strong> <code>${gtinLine}</code></span>
        </p>
        <div class="status-strip">
          <span class="chip ${product.gpsr_status === "compliant" ? "chip-ok" : "chip-warn"}">GPSR: ${esc(product.gpsr_status)}</span>
          ${eudr.applicable ? `<span class="chip ${product.eudr_status === "compliant" ? "chip-ok" : "chip-warn"}">EUDR: ${esc(product.eudr_status)}</span>` : ""}
          ${dpp.applicable ? `<span class="chip ${product.dpp_status === "ready" ? "chip-ok" : "chip-warn"}">DPP: ${esc(product.dpp_status)}</span>` : ""}
        </div>
      </div>
      <div class="passport-qr-box">
        <img src="${qrSvgUrl}" alt="QR Code für ${esc(product.title)}" width="132" height="132" />
        <a href="/api/passports/${encodeURIComponent(slug)}/qr.png" class="btn btn-quiet btn-sm">PNG laden</a>
      </div>
    </article>

    <section class="passport-card">
      <h2>${esc(t.gpsrTitle)}</h2>
      <dl class="kv-grid">
        <dt>${esc(t.mfg)}</dt><dd>${esc(gpsr.manufacturerName || "—")}</dd>
        <dt>${esc(t.addr)}</dt><dd>${esc(gpsr.manufacturerAddress || "—")}</dd>
        <dt>${esc(t.email)}</dt><dd>${esc(gpsr.manufacturerEmail || "—")}</dd>
        <dt>${esc(t.euRp)}</dt><dd>${esc(gpsr.euResponsiblePerson || "—")}</dd>
        <dt>${esc(t.safety)}</dt><dd>${esc(gpsr.safetyWarnings || "Keine besonderen Warnhinweise hinterlegt.")}</dd>
      </dl>
    </section>

    ${
      dppEntries.length > 0
        ? `<section class="passport-card">
      <h2>${esc(t.dppTitle)}</h2>
      <dl class="kv-grid">
        ${dppEntries
          .map(([k, v]) => `<dt>${esc(formatFieldLabel(k))}</dt><dd>${esc(v)}</dd>`)
          .join("")}
      </dl>
    </section>`
        : ""
    }

    ${
      eudr.applicable
        ? `<section class="passport-card">
      <h2>${esc(t.eudrTitle)}</h2>
      <dl class="kv-grid">
        <dt>Rohstoff / HS</dt><dd>${esc(eudr.commodity || "—")}</dd>
        <dt>Herkunftsland</dt><dd>${esc(eudr.originCountry || "—")}</dd>
        <dt>DDS-Referenznummer</dt><dd><code>${esc(eudr.ddsReference || "Ausstehend")}</code></dd>
        <dt>Charge / Lot</dt><dd>${esc(eudr.lotNumber || "—")}</dd>
      </dl>
    </section>`
        : ""
    }

    <section class="passport-card">
      <h2>${esc(t.proofTitle)}</h2>
      ${
        evidence.length > 0
          ? `<ul class="proof-list">
              ${evidence
                .map(
                  (e) =>
                    `<li>
                      <strong>${esc(e.filename)}</strong> — ${esc(e.supplier_name)}
                      <div class="mono-subtle">SHA-256: ${esc(String(e.sha256_hash || "").slice(0, 32))}… ${e.expires_at ? `· Gültig bis ${esc(e.expires_at)}` : ""}</div>
                    </li>`
                )
                .join("")}
            </ul>`
          : `<p class="muted">${esc(t.noProof)}</p>`
      }
    </section>

    <footer class="passport-footer">
      <p><strong>${esc(t.integrity)}:</strong> <code>${esc(config.publicPassportBaseUrl)}/${esc(slug)}</code> · Stand ${esc(String(product.last_scanned_at || "").slice(0, 10))}</p>
      <p>${esc(t.disclaimer)}</p>
      <p style="margin-top:6px;">
        Verifiziert mit <strong>KredoPass</strong> · Betreibst du selbst einen EU-Shopify-Shop?
        <a href="/check/digitaler-produktpass-shopify">Shop in 30 Sekunden kostenlos auf EmpCo, GPSR &amp; EUDR prüfen →</a>
      </p>
    </footer>
  </main>
</body>
</html>`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  };

  router.get("/p/:slug", renderPassport);
  router.get("/proxy/passport/:slug", renderPassport);

  return router;
}

function formatFieldLabel(key: string): string {
  const map: Record<string, string> = {
    mandatoryDate: "EU-Pflichttermin",
    batteryCategory: "Batteriekategorie",
    capacityWh: "Nennkapazität",
    nominalVoltage: "Nennspannung",
    chemistry: "Zellchemie",
    carbonFootprintKgCo2e: "CO2-Fußabdruck",
    recycledContentCobaltPct: "Rezyklatanteil Kobalt",
    recycledContentLithiumPct: "Rezyklatanteil Lithium",
    serialBatch: "Serien-/Chargencode",
    expectedLifetimeCycles: "Erwartete Lebensdauer",
    manufacturerId: "Hersteller-ID",
    materials: "Materialzusammensetzung",
    originCountry: "Herkunft",
    careInstructions: "Pflegehinweise",
    repairability: "Reparierbarkeit / Pflege",
    certifications: "Zertifizierungen",
  };
  return map[key] || key;
}
