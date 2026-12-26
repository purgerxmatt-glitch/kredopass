import { DbAdapter } from "../db/database.js";

export type RuleFamily = "empco" | "gpsr" | "eudr" | "dpp";
export type Severity = "critical" | "high" | "medium";

export interface ComplianceFindingDraft {
  ruleFamily: RuleFamily;
  severity: Severity;
  articleRef: string;
  matchedText: string;
  explanationDe: string;
  explanationEn: string;
  suggestedRewrite: string;
}

export interface ProductScanInput {
  id: string;
  title: string;
  vendor: string;
  productType: string;
  bodyHtml: string;
  gpsr: Record<string, unknown>;
  eudr: Record<string, unknown>;
  dpp: Record<string, unknown>;
  approvedEvidenceCount?: number;
}

export interface ProductScanResult {
  score: number;
  gpsrStatus: "compliant" | "incomplete" | "missing";
  empcoStatus: "clean" | "risk" | "critical";
  eudrStatus: "not_applicable" | "missing_dds" | "compliant";
  dppStatus: "not_applicable" | "action_required" | "ready";
  findings: ComplianceFindingDraft[];
  detectedEudrCommodity: string | null;
  detectedBatteryDpp: boolean;
}

interface EmpcoRule {
  pattern: RegExp;
  severity: Severity;
  articleRef: string;
  explanationDe: string;
  explanationEn: string;
  rewrite: string;
}

const EMPCO_RULES: EmpcoRule[] = [
  {
    pattern: /\b(100\s*%\s*)?(klimaneutral\w*|co2[- ]?neutral\w*|climate[- ]?neutral|carbon[- ]?neutral|net[- ]?zero)\b/gi,
    severity: "critical",
    articleRef: "EU-RL 2024/825 (EmpCo) Anhang I Nr. 4c / UWG",
    explanationDe:
      "Aussagen wie „klimaneutral“ oder „CO2-neutral“ sind seit 27.09.2026 EU-weit verboten, wenn sie auf CO2-Kompensation (Offsets) beruhen. Hohes Abmahnrisiko!",
    explanationEn:
      "Claims such as 'climate neutral' or 'carbon neutral' are banned across the EU since Sept 27, 2026 when based on carbon offsetting.",
    rewrite: "mit dokumentiert reduziertem CO2-Fußabdruck im Produktionsprozess",
  },
  {
    pattern: /\b(eigen\w*\s+(eco|öko|nachhaltigkeits?)[ -]?siegel\w*|self[- ]?made\s+eco[- ]?label|haus[- ]?siegel)\b/gi,
    severity: "critical",
    articleRef: "EU-RL 2024/825 (EmpCo) Anhang I Nr. 2a / UWG",
    explanationDe:
      "Selbst erstellte Nachhaltigkeits- oder Öko-Siegel ohne anerkannte unabhängige Dritt-Zertifizierung sind seit 27.09.2026 per se unzulässig.",
    explanationEn:
      "Self-created sustainability or eco labels without accredited third-party certification are per se prohibited since Sept 27, 2026.",
    rewrite: "geprüfte Materialqualität (Nachweis im Produktpass)",
  },
  {
    pattern: /\b(100\s*%\s*)?(umweltfreundlich\w*|umweltschonend\w*|eco[- ]?friendly|environmentally[- ]?friendly)\b/gi,
    severity: "high",
    articleRef: "EU-RL 2024/825 (EmpCo) Anhang I Nr. 4a / UWG",
    explanationDe:
      "Allgemeine Umweltaussagen („umweltfreundlich“, „eco-friendly“) sind ohne anerkannte, öffentlich nachprüfbare hervorragende Umweltleistung (z. B. EU Ecolabel / RWS / GOTS) unzulässig.",
    explanationEn:
      "Generic environmental claims ('eco-friendly', 'environmentally friendly') are prohibited unless substantiated by recognized excellent environmental performance.",
    rewrite: "ressourcenschonend gefertigt (Details & Nachweise im Produktpass)",
  },
  {
    pattern: /\b(100\s*%\s*)?(nachhaltig\w*|sustainable)\b/gi,
    severity: "high",
    articleRef: "EU-RL 2024/825 (EmpCo) Anhang I Nr. 4a / UWG",
    explanationDe:
      "Pauschale Aussagen wie „nachhaltig“ oder „100 % nachhaltig“ gelten ohne konkreten, verlinkten Zertifikats-Beleg als unzulässiges Greenwashing.",
    explanationEn:
      "Blanket 'sustainable' claims without specific, verifiable lifecycle or certification proof are restricted under EmpCo.",
    rewrite: "aus zertifizierter Herkunft gemäß Lieferanten-Nachweis",
  },
  {
    pattern: /\b(grün\w*\s+(öko[- ]?)?verpackung\w*|öko[- ]?verpackung\w*|green\s+packaging|biologisch\s+abbaubar\w*|biodegradable)\b/gi,
    severity: "high",
    articleRef: "EU-RL 2024/825 (EmpCo) Art. 6 & Anhang I Nr. 4a",
    explanationDe:
      "Pauschale Verpackungs- oder Abbaubarkeits-Aussagen müssen exakt benennen, auf welchen Teil und unter welchen Bedingungen sie zutreffen (z. B. EN 13432).",
    explanationEn:
      "Packaging or biodegradability claims must specify the exact material share and recognized standard (e.g., EN 13432).",
    rewrite: "Verpackung aus überwiegend recyceltem Karton (FSC-Mix)",
  },
];

const EUDR_PATTERNS: Array<{ commodity: string; regex: RegExp }> = [
  { commodity: "Kaffee (HS 0901)", regex: /\b(kaffee|espresso|coffee|arabica|robusta)\b/i },
  { commodity: "Kakao & Schokolade (HS 1801–1806)", regex: /\b(kakao|schokolade|cocoa|chocolate|praline)\b/i },
  { commodity: "Holz & Holzwaren (HS 44)", regex: /\b(holz|eiche|buche|massivholz|schneidebrett|wood|timber|oak|furniture|möbel)\b/i },
  { commodity: "Kautschuk / Naturgummi (HS 40)", regex: /\b(naturkautschuk|kautschuk|rubber|latex|reifen)\b/i },
  { commodity: "Papier & Karton (HS 48)", regex: /\b(notizbuch|kraftpapier|kartonage|notebook|stationery)\b/i },
  { commodity: "Soja (HS 1201)", regex: /\b(soja|sojawachs|soy\s+wax|soybean)\b/i },
];

const BATTERY_DPP_REGEX = /\b(e[- ]?bike\s*akku|rahmenakku|lmt\s*batter|lithium[- ]?ionen|e[- ]?scooter\s*akku|ev\s*battery|industrial\s*battery|500\s*wh|625\s*wh|750\s*wh|kwh)\b/i;

export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export function scanProductCompliance(input: ProductScanInput): ProductScanResult {
  const plainText = `${input.title} ${input.productType} ${stripHtml(input.bodyHtml)}`;
  const bodyPlain = stripHtml(input.bodyHtml);
  const findings: ComplianceFindingDraft[] = [];

  // 1. EmpCo Green Claims Scan (EU Directive 2024/825)
  const seenMatches = new Set<string>();
  for (const rule of EMPCO_RULES) {
    rule.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.pattern.exec(bodyPlain)) !== null) {
      const matchedText = match[0].trim();
      const key = `${rule.articleRef}:${matchedText.toLowerCase()}`;
      if (seenMatches.has(key)) continue;
      seenMatches.add(key);

      findings.push({
        ruleFamily: "empco",
        severity: rule.severity,
        articleRef: rule.articleRef,
        matchedText,
        explanationDe: rule.explanationDe,
        explanationEn: rule.explanationEn,
        suggestedRewrite: rule.rewrite,
      });
    }
  }

  // 2. GPSR Check (Regulation (EU) 2023/988 Art. 9 & 19)
  const gpsr = input.gpsr || {};
  const mfgName = String(gpsr.manufacturerName || "").trim();
  const mfgAddress = String(gpsr.manufacturerAddress || "").trim();
  const mfgEmail = String(gpsr.manufacturerEmail || "").trim();
  const euRp = String(gpsr.euResponsiblePerson || "").trim();
  const isNonEuManufacturer = /\b(cn|china|shenzhen|usa|us|united states|uk|united kingdom|hong kong|taiwan|jp|japan)\b/i.test(
    mfgAddress
  );

  let gpsrStatus: "compliant" | "incomplete" | "missing" = "compliant";
  if (!mfgName && !mfgAddress) {
    gpsrStatus = "missing";
    findings.push({
      ruleFamily: "gpsr",
      severity: "critical",
      articleRef: "VO (EU) 2023/988 (GPSR) Art. 19",
      matchedText: "Herstellerangaben fehlen komplett",
      explanationDe:
        "Jede EU-Produktseite muss Name, Postanschrift und elektronische Kontaktadresse des Herstellers (und ggf. EU-Verantwortlichen) anzeigen.",
      explanationEn:
        "Every EU product page must display manufacturer name, postal address, and electronic contact (plus EU Responsible Person if non-EU).",
      suggestedRewrite: "Lieferanten-PDF hochladen oder Hersteller-Profil zuweisen",
    });
  } else {
    const missingParts: string[] = [];
    if (!mfgName) missingParts.push("Herstellername");
    if (!mfgAddress) missingParts.push("Postanschrift");
    if (!mfgEmail) missingParts.push("E-Mail/Kontakt-URL");
    if (isNonEuManufacturer && !euRp) missingParts.push("EU-Verantwortliche Person (Non-EU Hersteller!)");

    if (missingParts.length > 0) {
      gpsrStatus = "incomplete";
      findings.push({
        ruleFamily: "gpsr",
        severity: isNonEuManufacturer && !euRp ? "critical" : "high",
        articleRef: "VO (EU) 2023/988 (GPSR) Art. 16 & Art. 19",
        matchedText: `Fehlende GPSR-Pflichtfelder: ${missingParts.join(", ")}`,
        explanationDe: `Auf der Produktseite fehlen noch Pflichtfelder gemäß GPSR: ${missingParts.join(", ")}.`,
        explanationEn: `Missing required GPSR fields on storefront: ${missingParts.join(", ")}.`,
        suggestedRewrite: "Per Lieferanten-Magic-Link oder PDF-Upload automatisch ergänzen",
      });
    }
  }

  // 3. EUDR Exposure & DDS Check (Regulation (EU) 2023/1115 — Dec 30, 2026 / June 30, 2027)
  let detectedEudrCommodity: string | null = null;
  for (const p of EUDR_PATTERNS) {
    if (p.regex.test(plainText)) {
      detectedEudrCommodity = p.commodity;
      break;
    }
  }
  const eudr = input.eudr || {};
  const eudrApplicable = Boolean(eudr.applicable) || Boolean(detectedEudrCommodity);
  const ddsRef = String(eudr.ddsReference || "").trim();
  let eudrStatus: "not_applicable" | "missing_dds" | "compliant" = "not_applicable";

  if (eudrApplicable) {
    if (!ddsRef) {
      eudrStatus = "missing_dds";
      findings.push({
        ruleFamily: "eudr",
        severity: "high",
        articleRef: "VO (EU) 2023/1115 (EUDR) Art. 4 & 5 — Frist 30.06.2027 (KMU)",
        matchedText: `EUDR-Rohstoff erkannt (${String(eudr.commodity || detectedEudrCommodity)}): DDS-Referenznummer fehlt`,
        explanationDe:
          "Dieses Produkt enthält einen EUDR-regulierten Rohstoff. Für Import/Handel sind Sorgfaltserklärung (DDS-Referenznummer) und 5-Jahres-Lieferantennachweis Pflicht (Strafen bis 4 % Umsatz).",
        explanationEn:
          "This product contains an EUDR-regulated commodity. A Due Diligence Statement (DDS) reference and 5-year supplier traceability archive are mandatory.",
        suggestedRewrite: "DDS-Referenznummer & Ursprungsnachweis per Lieferanten-Link anfordern",
      });
    } else {
      eudrStatus = "compliant";
    }
  }

  // 4. EU Digital Product Passport / Battery Passport (Feb 18, 2027)
  const detectedBatteryDpp = BATTERY_DPP_REGEX.test(plainText) || String(input.dpp?.category || "") === "lmt_battery";
  const dpp = input.dpp || {};
  let dppStatus: "not_applicable" | "action_required" | "ready" = "not_applicable";

  if (detectedBatteryDpp) {
    const hasCoreBatteryFields = Boolean(dpp.capacityWh && dpp.chemistry && dpp.carbonFootprintKgCo2e);
    if (!hasCoreBatteryFields) {
      dppStatus = "action_required";
      findings.push({
        ruleFamily: "dpp",
        severity: "critical",
        articleRef: "VO (EU) 2023/1542 (BatterieVO) Anhang XIII — Frist 18.02.2027",
        matchedText: "EU-Batteriepass (LMT/EV/>2kWh) unvollständig",
        explanationDe:
          "Ab dem 18. Februar 2027 ist für E-Bike-/LMT- und Industriebatterien (>2 kWh) ein öffentlicher QR-Batteriepass Pflicht.",
        explanationEn:
          "From February 18, 2027, an electronic QR Battery Passport is legally mandatory for LMT (e-bike), EV, and industrial (>2 kWh) batteries.",
        suggestedRewrite: "Batteriepass-Datenblatt hochladen und QR-Pass veröffentlichen",
      });
    } else {
      dppStatus = "ready";
    }
  } else if (Boolean(dpp.applicable)) {
    dppStatus = dpp.materials ? "ready" : "action_required";
  }

  // Determine EmpCo status
  const empcoFindings = findings.filter((f) => f.ruleFamily === "empco");
  const empcoStatus: "clean" | "risk" | "critical" = empcoFindings.some((f) => f.severity === "critical")
    ? "critical"
    : empcoFindings.length > 0
      ? "risk"
      : "clean";

  // Calculate 0–100 Compliance Score
  let score = 100;
  for (const f of findings) {
    if (f.severity === "critical") score -= 28;
    else if (f.severity === "high") score -= 16;
    else score -= 8;
  }
  if (input.approvedEvidenceCount && input.approvedEvidenceCount > 0 && score < 100) {
    score = Math.min(100, score + 5);
  }
  score = Math.max(5, Math.min(100, score));

  return {
    score,
    gpsrStatus,
    empcoStatus,
    eudrStatus,
    dppStatus,
    findings,
    detectedEudrCommodity,
    detectedBatteryDpp,
  };
}

/**
 * Applies a 1-click EmpCo safe rewrite directly inside HTML while preserving surrounding markup.
 */
export function applySafeRewriteToHtml(
  bodyHtml: string,
  matchedText: string,
  replacement: string
): string {
  if (!matchedText || !replacement) return bodyHtml;
  const escaped = matchedText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "i");
  return bodyHtml.replace(regex, replacement);
}

/**
 * Re-scans a single persisted product and refreshes open findings while keeping fixed/substantiated records.
 */
export async function scanPersistedProduct(db: DbAdapter, shopDomain: string, productId: string): Promise<void> {
  const row = await db.queryOne<{
    id: string;
    title: string;
    vendor: string;
    product_type: string;
    body_html: string;
    gpsr_json: string;
    eudr_json: string;
    dpp_json: string;
  }>(
    `SELECT id, title, vendor, product_type, body_html, gpsr_json, eudr_json, dpp_json
     FROM products WHERE id = $1 AND shop_domain = $2`,
    [productId, shopDomain]
  );
  if (!row) return;

  const gpsr = safeJsonParse(row.gpsr_json);
  const eudr = safeJsonParse(row.eudr_json);
  const dpp = safeJsonParse(row.dpp_json);

  const approvedEvidence = await db.query<{ id: string }>(
    `SELECT id FROM evidence_documents WHERE shop_domain = $1 AND status = 'approved' AND linked_product_ids LIKE $2`,
    [shopDomain, `%${productId}%`]
  );

  // Check if any EmpCo findings were explicitly substantiated with an approved certificate
  const substantiatedRows = await db.query<{ matched_text: string }>(
    `SELECT matched_text FROM findings WHERE shop_domain = $1 AND product_id = $2 AND status IN ('substantiated','dismissed')`,
    [shopDomain, productId]
  );
  const substantiatedSet = new Set(substantiatedRows.map((r) => r.matched_text.toLowerCase()));

  const result = scanProductCompliance({
    id: row.id,
    title: row.title,
    vendor: row.vendor,
    productType: row.product_type,
    bodyHtml: row.body_html,
    gpsr,
    eudr,
    dpp,
    approvedEvidenceCount: approvedEvidence.length,
  });

  // Remove old open findings for this product and insert fresh findings
  await db.execute(
    `DELETE FROM findings WHERE shop_domain = $1 AND product_id = $2 AND status = 'open'`,
    [shopDomain, productId]
  );

  const now = new Date().toISOString();
  let effectivePenalty = 0;

  for (const f of result.findings) {
    if (f.ruleFamily === "empco" && substantiatedSet.has(f.matchedText.toLowerCase())) {
      continue;
    }
    if (f.severity === "critical") effectivePenalty += 28;
    else if (f.severity === "high") effectivePenalty += 16;
    else effectivePenalty += 8;

    const fid = `fnd_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await db.execute(
      `INSERT INTO findings (
        id, shop_domain, product_id, rule_family, severity, article_ref, matched_text,
        explanation_de, explanation_en, suggested_rewrite, status, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'open',$11,$11)`,
      [
        fid,
        shopDomain,
        productId,
        f.ruleFamily,
        f.severity,
        f.articleRef,
        f.matchedText,
        f.explanationDe,
        f.explanationEn,
        f.suggestedRewrite,
        now,
      ]
    );
  }

  const adjustedScore = Math.max(5, Math.min(100, 100 - effectivePenalty));
  const openEmpco = await db.query<{ severity: string }>(
    `SELECT severity FROM findings WHERE shop_domain = $1 AND product_id = $2 AND rule_family = 'empco' AND status = 'open'`,
    [shopDomain, productId]
  );
  const effectiveEmpcoStatus = openEmpco.some((f) => f.severity === "critical")
    ? "critical"
    : openEmpco.length > 0
      ? "risk"
      : "clean";

  await db.execute(
    `UPDATE products
     SET compliance_score = $1, gpsr_status = $2, empco_status = $3,
         eudr_status = $4, dpp_status = $5, last_scanned_at = $6
     WHERE id = $7 AND shop_domain = $8`,
    [
      adjustedScore,
      result.gpsrStatus,
      effectiveEmpcoStatus,
      result.eudrStatus,
      result.dppStatus,
      now,
      productId,
      shopDomain,
    ]
  );
}

export async function rescanEntireShop(db: DbAdapter, shopDomain: string): Promise<void> {
  const products = await db.query<{ id: string }>(
    `SELECT id FROM products WHERE shop_domain = $1`,
    [shopDomain]
  );
  for (const p of products) {
    await scanPersistedProduct(db, shopDomain, p.id);
  }
}

export function safeJsonParse(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
