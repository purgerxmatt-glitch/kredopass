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
    noSafety: "Keine besonderen Warnhinweise hinterlegt.",
    dppTitle: "Material-, Produktpass- & Batteriedaten (ESPR / EU 2023/1542)",
    eudrTitle: "Herkunft & Entwaldungsfreiheit (VO (EU) 2023/1115 — EUDR)",
    eudrCommodity: "Rohstoff / HS",
    eudrOrigin: "Herkunftsland",
    eudrDds: "DDS-Referenznummer",
    eudrPending: "Ausstehend",
    eudrLot: "Charge / Lot",
    proofTitle: "Verifizierte Nachweise & Zertifikate (EmpCo 2024/825)",
    noProof: "Noch keine externen Zertifikate hinterlegt.",
    validUntil: "Gültig bis",
    downloadPng: "PNG laden",
    integrity: "Kryptografischer Nachweis",
    updated: "Stand",
    disclaimer: "Bereitgestellt über KredoPass (EU-Hosting). Technische Produktdokumentation — keine Rechtsberatung.",
    ctaPrefix: "Verifiziert mit",
    ctaPrompt: "Betreibst du selbst einen EU-Shopify-Shop?",
    ctaLinkText: "Shop in 30 Sekunden kostenlos auf EmpCo, GPSR & EUDR prüfen →",
    ctaHref: "/digitaler-produktpass-shopify",
  },
  en: {
    badge: "EU Digital Product Passport & Safety Record",
    gpsrTitle: "Product Safety & Manufacturer (Reg. (EU) 2023/988 — GPSR)",
    mfg: "Manufacturer",
    addr: "Postal Address",
    email: "Electronic Contact",
    euRp: "EU Responsible Person",
    safety: "Safety & Warning Information",
    noSafety: "No specific safety warnings listed.",
    dppTitle: "Material, Product Passport & Battery Data (ESPR / EU 2023/1542)",
    eudrTitle: "Origin & Deforestation Due Diligence (Reg. (EU) 2023/1115 — EUDR)",
    eudrCommodity: "Commodity / HS Code",
    eudrOrigin: "Country of Origin",
    eudrDds: "DDS Reference Number",
    eudrPending: "Pending",
    eudrLot: "Batch / Lot",
    proofTitle: "Verified Proof Documents & Certificates (EmpCo 2024/825)",
    noProof: "No external certificates published yet.",
    validUntil: "Valid until",
    downloadPng: "Download PNG",
    integrity: "Cryptographic Verification",
    updated: "Updated",
    disclaimer: "Hosted in the EU via KredoPass. Technical product documentation — not legal advice.",
    ctaPrefix: "Verified with",
    ctaPrompt: "Running a Shopify store selling into the EU?",
    ctaLinkText: "Run a free 30-second EU compliance check →",
    ctaHref: "/en/shopify-eu-compliance",
  },
  fr: {
    badge: "Passeport Numérique Produit UE & Sécurité",
    gpsrTitle: "Sécurité des produits & Fabricant (Règl. (UE) 2023/988 — GPSR)",
    mfg: "Fabricant",
    addr: "Adresse postale",
    email: "Contact électronique",
    euRp: "Personne responsable dans l'UE",
    safety: "Avertissements et consignes de sécurité",
    noSafety: "Aucun avertissement particulier renseigné.",
    dppTitle: "Matériaux, Passeport Produit & Batterie (ESPR / UE 2023/1542)",
    eudrTitle: "Origine & Zéro Déforestation (Règl. (UE) 2023/1115 — EUDR)",
    eudrCommodity: "Matière / Code SH",
    eudrOrigin: "Pays d'origine",
    eudrDds: "Référence DDS",
    eudrPending: "En attente",
    eudrLot: "Lot / Série",
    proofTitle: "Certificats et preuves vérifiés (EmpCo 2024/825)",
    noProof: "Aucun certificat externe publié pour le moment.",
    validUntil: "Valable jusqu'au",
    downloadPng: "Télécharger PNG",
    integrity: "Vérification cryptographique",
    updated: "Mis à jour",
    disclaimer: "Hébergé dans l'UE via KredoPass. Documentation technique produit — ne constitue pas un avis juridique.",
    ctaPrefix: "Vérifié avec",
    ctaPrompt: "Vous gérez une boutique Shopify en Europe ?",
    ctaLinkText: "Audit conformité UE gratuit en 30 secondes →",
    ctaHref: "/en/shopify-eu-compliance",
  },
  it: {
    badge: "Passaporto Digitale di Prodotto UE & Sicurezza",
    gpsrTitle: "Sicurezza Prodotto & Fabbricante (Reg. (UE) 2023/988 — GPSR)",
    mfg: "Fabbricante",
    addr: "Indirizzo postale",
    email: "Contatto elettronico",
    euRp: "Persona responsabile nell'UE",
    safety: "Avvertenze e informazioni di sicurezza",
    noSafety: "Nessuna avvertenza specifica indicata.",
    dppTitle: "Materiali, Passaporto Prodotto & Batteria (ESPR / UE 2023/1542)",
    eudrTitle: "Origine e Due Diligence EUDR (Reg. (UE) 2023/1115)",
    eudrCommodity: "Materia prima / Codice SA",
    eudrOrigin: "Paese di origine",
    eudrDds: "Riferimento DDS",
    eudrPending: "In attesa",
    eudrLot: "Lotto",
    proofTitle: "Certificati e prove verificate (EmpCo 2024/825)",
    noProof: "Nessun certificato esterno ancora pubblicato.",
    validUntil: "Valido fino al",
    downloadPng: "Scarica PNG",
    integrity: "Verifica crittografica",
    updated: "Aggiornato",
    disclaimer: "Ospitato nell'UE tramite KredoPass. Documentazione tecnica — non costituisce consulenza legale.",
    ctaPrefix: "Verificato con",
    ctaPrompt: "Gestisci uno store Shopify in Europa?",
    ctaLinkText: "Controllo conformità UE gratuito in 30 secondi →",
    ctaHref: "/en/shopify-eu-compliance",
  },
  es: {
    badge: "Pasaporte Digital de Producto UE y Seguridad",
    gpsrTitle: "Seguridad del producto y fabricante (Regl. (UE) 2023/988 — GPSR)",
    mfg: "Fabricante",
    addr: "Dirección postal",
    email: "Contacto electrónico",
    euRp: "Persona responsable en la UE",
    safety: "Advertencias e información de seguridad",
    noSafety: "No se han registrado advertencias específicas.",
    dppTitle: "Materiales, Pasaporte y Batería (ESPR / UE 2023/1542)",
    eudrTitle: "Origen y Debida Diligencia EUDR (Regl. (UE) 2023/1115)",
    eudrCommodity: "Materia prima / Código SA",
    eudrOrigin: "País de origen",
    eudrDds: "Referencia DDS",
    eudrPending: "Pendiente",
    eudrLot: "Lote",
    proofTitle: "Certificados y pruebas verificadas (EmpCo 2024/825)",
    noProof: "Aún no se han publicado certificados externos.",
    validUntil: "Válido hasta",
    downloadPng: "Descargar PNG",
    integrity: "Verificación criptográfica",
    updated: "Actualizado",
    disclaimer: "Alojado en la UE mediante KredoPass. Documentación técnica — no constituye asesoramiento legal.",
    ctaPrefix: "Verificado con",
    ctaPrompt: "¿Tienes una tienda Shopify en la UE?",
    ctaLinkText: "Revisión gratuita de cumplimiento UE en 30 segundos →",
    ctaHref: "/en/shopify-eu-compliance",
  },
};

function detectPassportLang(req: Request): string {
  const q = String(req.query.lang || "").toLowerCase();
  if (LABELS[q]) return q;
  const accept = String(req.headers["accept-language"] || "").toLowerCase();
  for (const code of ["de", "en", "fr", "it", "es"]) {
    if (accept.startsWith(code)) return code;
  }
  return "en";
}

export function createPublicPagesRouter(db: DbAdapter): Router {
  const router = Router();

  const renderPassport = async (req: Request, res: Response) => {
    const slug = String(req.params.slug || "");
    const lang = detectPassportLang(req);
    const t = LABELS[lang];

    const product = await db.queryOne<Record<string, unknown>>(
      `SELECT p.*, s.shop_name FROM products p
       LEFT JOIN shops s ON s.shop_domain = p.shop_domain
       WHERE p.passport_slug = $1`,
      [slug]
    );

    if (!product) {
      res.status(404).send("<h1>Product Passport Not Found</h1><p>The requested QR Digital Product Passport does not exist.</p>");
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
  <meta name="description" content="${esc(t.badge)} — ${esc(product.title)} (${esc(product.gtin || product.sku)})." />
  <link rel="stylesheet" href="/assets/styles.css?v=3" />
</head>
<body class="passport-body">
  <header class="passport-topbar">
    <div class="passport-topbar-inner">
      <a href="/?lang=${lang === "de" ? "de" : "en"}" class="brand-mark">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>KredoPass</span>
      </a>
      <nav class="lang-switch" aria-label="Language">
        ${["de", "en", "fr", "it", "es"]
          .map(
            (l) =>
              `<a href="?lang=${l}" class="lang-btn${l === lang ? " is-active" : ""}">${l.toUpperCase()}</a>`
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
        <img src="${qrSvgUrl}" alt="QR Code ${esc(product.title)}" width="132" height="132" />
        <a href="/api/passports/${encodeURIComponent(slug)}/qr.png" class="btn btn-quiet btn-sm">${esc(t.downloadPng)}</a>
      </div>
    </article>

    <section class="passport-card">
      <h2>${esc(t.gpsrTitle)}</h2>
      <dl class="kv-grid">
        <dt>${esc(t.mfg)}</dt><dd>${esc(gpsr.manufacturerName || "—")}</dd>
        <dt>${esc(t.addr)}</dt><dd>${esc(gpsr.manufacturerAddress || "—")}</dd>
        <dt>${esc(t.email)}</dt><dd>${esc(gpsr.manufacturerEmail || "—")}</dd>
        <dt>${esc(t.euRp)}</dt><dd>${esc(gpsr.euResponsiblePerson || "—")}</dd>
        <dt>${esc(t.safety)}</dt><dd>${esc(gpsr.safetyWarnings || t.noSafety)}</dd>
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
        <dt>${esc(t.eudrCommodity)}</dt><dd>${esc(eudr.commodity || "—")}</dd>
        <dt>${esc(t.eudrOrigin)}</dt><dd>${esc(eudr.originCountry || "—")}</dd>
        <dt>${esc(t.eudrDds)}</dt><dd><code>${esc(eudr.ddsReference || t.eudrPending)}</code></dd>
        <dt>${esc(t.eudrLot)}</dt><dd>${esc(eudr.lotNumber || "—")}</dd>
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
                      <div class="mono-subtle">SHA-256: ${esc(String(e.sha256_hash || "").slice(0, 32))}… ${e.expires_at ? `· ${esc(t.validUntil)} ${esc(e.expires_at)}` : ""}</div>
                    </li>`
                )
                .join("")}
            </ul>`
          : `<p class="muted">${esc(t.noProof)}</p>`
      }
    </section>

    <footer class="passport-footer">
      <p><strong>${esc(t.integrity)}:</strong> <code>${esc(config.publicPassportBaseUrl)}/${esc(slug)}</code> · ${esc(t.updated)} ${esc(String(product.last_scanned_at || "").slice(0, 10))}</p>
      <p>${esc(t.disclaimer)}</p>
      <p style="margin-top:6px;">
        ${esc(t.ctaPrefix)} <strong>KredoPass</strong> · ${esc(t.ctaPrompt)}
        <a href="${esc(t.ctaHref)}">${esc(t.ctaLinkText)}</a>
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
