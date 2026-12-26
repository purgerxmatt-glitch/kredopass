import { config } from "../config.js";

export interface ExtractedDocumentData {
  manufacturerName?: string;
  manufacturerAddress?: string;
  manufacturerEmail?: string;
  euResponsiblePerson?: string;
  safetyWarnings?: string;
  certifications: string[];
  eudrDdsReference?: string;
  eudrOriginCountry?: string;
  eudrLotNumber?: string;
  eudrCommodity?: string;
  batteryCapacityWh?: string;
  batteryChemistry?: string;
  carbonFootprintKgCo2e?: string;
  expiresAt?: string;
  confidence: number;
  extractionEngine: string;
}

/**
 * Pure-Node text extractor for plain text, JSON, CSV, and uncompressed/standard PDF text streams.
 */
export function extractTextFromBuffer(buffer: Buffer, mimeType: string, filename: string): string {
  const lower = `${mimeType} ${filename}`.toLowerCase();
  if (lower.includes("pdf") || buffer.subarray(0, 5).toString("latin1") === "%PDF-") {
    const latin = buffer.toString("latin1");
    const chunks: string[] = [];
    // Extract literal strings inside PDF text operators: (text) Tj / TJ
    const parenRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
    let m: RegExpExecArray | null;
    while ((m = parenRegex.exec(latin)) !== null) {
      const cleaned = m[1]
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, " ")
        .replace(/\\t/g, " ")
        .replace(/\\([()\\])/g, "$1")
        .trim();
      if (cleaned.length >= 2 && /[A-Za-z0-9ÄÖÜäöüß@._-]/.test(cleaned)) {
        chunks.push(cleaned);
      }
    }
    if (chunks.length > 0) {
      return chunks.join(" ").replace(/\s+/g, " ").trim();
    }
    // Fallback: extract printable ASCII/UTF-8 runs
    return buffer
      .toString("utf8")
      .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 12000);
  }

  return buffer.toString("utf8").trim().slice(0, 16000);
}

/**
 * Deterministic EU Compliance Document Parser (works with zero external API keys & as fallback).
 */
export function extractStructuredComplianceDeterministic(rawText: string): ExtractedDocumentData {
  const text = rawText.replace(/\r/g, "\n");
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const ddsMatch = text.match(/\b(?:EU[- ]?DDS[- ]?[A-Z0-9-]{4,}|DDS[- ]?REF[:\s#]*([A-Z0-9-]{6,})|\d{2}[A-Z]{2}[A-Z0-9]{10,})\b/i);
  const lotMatch = text.match(/(?:Lot|Charge|Batch|Chargennummer)[:\s#]+([A-Z0-9._-]{3,32})/i);
  const mfgMatch = text.match(/(?:Manufacturer|Hersteller|Operator|Holder|Lieferant|Company)[:\s]+([^\n,;]{3,80})/i);
  const addrMatch = text.match(/(?:Address|Adresse|Anschrift|Street)[:\s]+([^\n]{8,120})/i);
  const euRpMatch = text.match(/(?:EU Responsible Person|EU[- ]?Verantwortliche\w*|Authorized Representative|EU[- ]?Importeur)[:\s]+([^\n]{5,120})/i);
  const originMatch = text.match(/(?:Origin|Herkunft|Herkunftsland|Country of Origin)[:\s]+([^\n;]{3,60})/i);
  const safetyMatch = text.match(/(?:Safety|Warnhinweis\w*|Sicherheitshinweis\w*|Warning)[:\s]+([^\n]{8,180})/i);
  const expiryMatch = text.match(/(?:Valid until|Gültig bis|Expires|Ablaufdatum)[:\s]+(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})/i);
  const whMatch = text.match(/\b(\d{2,4}\s*Wh)\b/i);
  const chemMatch = text.match(/\b(Li-Ion(?:\s+NMC\s*\d*)?|LFP|LiFePO4|Lithium[- ]?Ion\w*)\b/i);
  const co2Match = text.match(/(\d+(?:[.,]\d+)?\s*kg\s*CO2e?(?:\s*\/\s*[A-Za-zÄÖÜäöüß]+)?)/i);

  const certifications: string[] = [];
  const certRegexes = [
    /\b(GOTS(?:\s*#?[A-Z0-9-]+)?)\b/gi,
    /\b(RWS(?:\s*#?[A-Z0-9-]+)?|Responsible Wool Standard(?:\s*\([^)]+\))?)\b/gi,
    /\b(FSC(?:\s*(?:100%|Mix|Recycled|#?[A-Z0-9-]+))?)\b/gi,
    /\b(PEFC(?:\s*#?[A-Z0-9-]+)?)\b/gi,
    /\b(OEKO-TEX(?:\s+Standard\s*100)?)\b/gi,
    /\b(EU\s*Ecolabel|Blauer\s*Engel|ISO\s*14001|Fairtrade|EU[- ]?Bio(?:-Siegel)?)\b/gi,
    /\b(CE\s*(?:Declaration|Konformitätserklärung|Kennzeichnung)?)\b/gi,
  ];
  for (const r of certRegexes) {
    let m: RegExpExecArray | null;
    while ((m = r.exec(text)) !== null) {
      const val = m[0].trim();
      if (val && !certifications.includes(val)) certifications.push(val);
    }
  }

  let expiresAt: string | undefined;
  if (expiryMatch?.[1]) {
    const rawDate = expiryMatch[1];
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(rawDate)) {
      const [dd, mm, yyyy] = rawDate.split(".");
      expiresAt = `${yyyy}-${mm}-${dd}`;
    } else {
      expiresAt = rawDate;
    }
  }

  let fieldHits = 0;
  if (mfgMatch) fieldHits++;
  if (emailMatch) fieldHits++;
  if (ddsMatch) fieldHits++;
  if (certifications.length > 0) fieldHits++;
  if (addrMatch || euRpMatch) fieldHits++;

  return {
    manufacturerName: mfgMatch?.[1]?.trim(),
    manufacturerAddress: addrMatch?.[1]?.trim(),
    manufacturerEmail: emailMatch?.[0]?.trim(),
    euResponsiblePerson: euRpMatch?.[1]?.trim(),
    safetyWarnings: safetyMatch?.[1]?.trim(),
    certifications,
    eudrDdsReference: (ddsMatch?.[1] || ddsMatch?.[0])?.trim(),
    eudrOriginCountry: originMatch?.[1]?.trim(),
    eudrLotNumber: lotMatch?.[1]?.trim(),
    batteryCapacityWh: whMatch?.[1]?.trim(),
    batteryChemistry: chemMatch?.[1]?.trim(),
    carbonFootprintKgCo2e: co2Match?.[1]?.trim(),
    expiresAt,
    confidence: Math.min(0.95, Number((0.62 + fieldHits * 0.07).toFixed(2))),
    extractionEngine: "kredopass-eu-deterministic-v1",
  };
}

/**
 * Provider-agnostic AI Document Agent (supports Mistral EU, OpenAI-compatible, Anthropic, or Local).
 * Zero Google dependency — preserves complete account & hosting separation on Hetzner.
 */
export async function extractComplianceFromDocument(rawText: string): Promise<ExtractedDocumentData> {
  const baseline = extractStructuredComplianceDeterministic(rawText);

  if (config.aiProvider === "local" || !config.aiApiKey) {
    return baseline;
  }

  const systemPrompt =
    "You are KredoPass, a strict EU product compliance extraction engine (GPSR 2023/988, EmpCo 2024/825, EUDR 2023/1115, Battery Reg 2023/1542). " +
    "Extract ONLY facts explicitly present in the document. Never invent fields. Return valid JSON with keys: " +
    "manufacturerName, manufacturerAddress, manufacturerEmail, euResponsiblePerson, safetyWarnings, certifications (string[]), " +
    "eudrDdsReference, eudrOriginCountry, eudrLotNumber, eudrCommodity, batteryCapacityWh, batteryChemistry, carbonFootprintKgCo2e, expiresAt (YYYY-MM-DD).";

  try {
    if (config.aiProvider === "mistral" || config.aiProvider === "openai") {
      const res = await fetch(`${config.aiBaseUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.aiApiKey}`,
        },
        body: JSON.stringify({
          model: config.aiModel,
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: rawText.slice(0, 12000) },
          ],
        }),
      });
      if (!res.ok) return baseline;
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = json.choices?.[0]?.message?.content;
      if (!content) return baseline;
      const parsed = JSON.parse(content) as Partial<ExtractedDocumentData>;
      return {
        ...baseline,
        ...parsed,
        certifications: Array.isArray(parsed.certifications)
          ? parsed.certifications
          : baseline.certifications,
        confidence: 0.94,
        extractionEngine: `${config.aiProvider}:${config.aiModel}`,
      };
    }

    if (config.aiProvider === "anthropic") {
      const res = await fetch(`${config.aiBaseUrl.replace(/\/+$/, "")}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": config.aiApiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: config.aiModel || "claude-3-5-haiku-latest",
          max_tokens: 1024,
          system: systemPrompt,
          messages: [{ role: "user", content: rawText.slice(0, 12000) }],
        }),
      });
      if (!res.ok) return baseline;
      const json = (await res.json()) as { content?: Array<{ text?: string }> };
      const textBlock = json.content?.[0]?.text || "";
      const jsonMatch = textBlock.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return baseline;
      const parsed = JSON.parse(jsonMatch[0]) as Partial<ExtractedDocumentData>;
      return {
        ...baseline,
        ...parsed,
        certifications: Array.isArray(parsed.certifications)
          ? parsed.certifications
          : baseline.certifications,
        confidence: 0.94,
        extractionEngine: `anthropic:${config.aiModel}`,
      };
    }
  } catch {
    return baseline;
  }

  return baseline;
}

/**
 * Matches extracted document text & metadata to the most relevant catalog products.
 */
export function matchDocumentToProducts(
  extracted: ExtractedDocumentData,
  rawText: string,
  catalog: Array<{ id: string; title: string; vendor: string; product_type: string; sku: string }>
): string[] {
  const haystack = `${rawText} ${extracted.manufacturerName || ""} ${extracted.eudrCommodity || ""}`.toLowerCase();
  const matched: string[] = [];

  for (const prod of catalog) {
    let score = 0;
    if (prod.sku && haystack.includes(prod.sku.toLowerCase())) score += 5;
    if (prod.vendor) {
      const vendorWord = prod.vendor.toLowerCase().split(/\s+/)[0];
      if (vendorWord.length >= 4 && haystack.includes(vendorWord)) score += 4;
    }
    const titleWords = prod.title
      .toLowerCase()
      .split(/[^a-zäöüß0-9]+/)
      .filter((w) => w.length >= 5);
    for (const w of titleWords) {
      if (haystack.includes(w)) score += 2;
    }
    if (score >= 3) matched.push(prod.id);
  }

  return matched;
}
