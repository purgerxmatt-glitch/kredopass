import dns from "node:dns/promises";
import net from "node:net";
import { scanProductCompliance, stripHtml, ComplianceFindingDraft } from "./complianceScanner.js";

export interface PublicWebScanResult {
  targetUrl: string;
  scannedAt: string;
  isShopifyDetected: boolean;
  productsAnalyzed: number;
  overallScore: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  summary: {
    empcoViolations: number;
    gpsrIssues: number;
    eudrExposedProducts: number;
    batteryDppProducts: number;
    withdrawalButtonDetected: boolean;
    gpsrKeywordsDetected: boolean;
  };
  topFindings: Array<ComplianceFindingDraft & { productTitle: string }>;
  mode: "live_fetch" | "demo_preset";
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  const normalized = ip.toLowerCase();
  return (
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe80") ||
    normalized.startsWith("::ffff:127.") ||
    normalized.startsWith("::ffff:10.") ||
    normalized.startsWith("::ffff:192.168.")
  );
}

const DEMO_PRESETS: Record<
  string,
  {
    displayUrl: string;
    withdrawalButtonDetected: boolean;
    gpsrKeywordsDetected: boolean;
    products: Array<{ title: string; vendor: string; productType: string; bodyHtml: string }>;
  }
> = {
  "demo://kaffee-roesterei": {
    displayUrl: "https://alpenroesterei-beispiel.de",
    withdrawalButtonDetected: true,
    gpsrKeywordsDetected: false,
    products: [
      {
        title: "Bio-Espresso Bergkraft 1kg",
        vendor: "AlpenRösterei",
        productType: "Kaffee",
        bodyHtml:
          "<p>Unser 100% klimaneutraler Espresso aus nachhaltigem Anbau in Kolumbien. Verpackt in unserer grünen Öko-Verpackung.</p>",
      },
      {
        title: "Schokolade Edelbitter 75% Kakao",
        vendor: "AlpenRösterei",
        productType: "Schokolade",
        bodyHtml:
          "<p>Umweltfreundliche Bean-to-Bar Schokolade mit unserem eigenen Eco-Siegel und CO2-neutralem Versand.</p>",
      },
    ],
  },
  "demo://ebike-shop": {
    displayUrl: "https://alpin-ebike-beispiel.at",
    withdrawalButtonDetected: false,
    gpsrKeywordsDetected: false,
    products: [
      {
        title: "E-Bike Rahmenakku 625Wh Lithium-Ionen (LMT)",
        vendor: "Shenzhen CellTech",
        productType: "E-Bike Akku",
        bodyHtml:
          "<p>Hochleistungs-Akku 625 Wh für E-Bikes. Umweltschonend produziert, lange Reichweite.</p>",
      },
      {
        title: "E-Bike Fahrradreifen Naturkautschuk 29 Zoll",
        vendor: "TrailGrip",
        productType: "Reifen",
        bodyHtml: "<p>100% nachhaltiger Naturkautschuk-Reifen, eco-friendly und pannensicher.</p>",
      },
    ],
  },
  "demo://holz-manufaktur": {
    displayUrl: "https://holzwerk-beispiel.de",
    withdrawalButtonDetected: true,
    gpsrKeywordsDetected: true,
    products: [
      {
        title: "Massivholz Schneidebrett Eiche XL",
        vendor: "Holzwerk",
        productType: "Holzwaren",
        bodyHtml:
          "<p>Gefertigt aus regionaler Eiche. 100% nachhaltig und klimaneutral hergestellt.</p>",
      },
      {
        title: "Notizbuch Kraftpapier A5",
        vendor: "Holzwerk",
        productType: "Papier",
        bodyHtml: "<p>Biologisch abbaubar und 100% umweltfreundlich.</p>",
      },
    ],
  },
};

export async function runPublicWebScan(rawUrlInput: string): Promise<PublicWebScanResult> {
  const trimmed = rawUrlInput.trim();

  // Instant built-in demo presets for frictionless testing
  if (trimmed.startsWith("demo://")) {
    const preset = DEMO_PRESETS[trimmed] || DEMO_PRESETS["demo://kaffee-roesterei"];
    return aggregateScanResults(
      preset.displayUrl,
      true,
      preset.withdrawalButtonDetected,
      preset.gpsrKeywordsDetected,
      preset.products,
      "demo_preset"
    );
  }

  let normalizedUrl = trimmed;
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = `https://${normalizedUrl}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(normalizedUrl);
  } catch {
    throw new Error("Bitte eine gültige Shop-URL eingeben (z. B. mein-shop.de).");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Nur HTTP/HTTPS URLs sind zulässig.");
  }

  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Lokale oder interne Hostnamen können nicht gescannt werden.");
  }

  // SSRF protection: resolve DNS and verify public IP
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Private IP-Adressen sind blockiert.");
  } else {
    try {
      const addresses = await dns.lookup(host, { all: true });
      if (addresses.some((a) => isPrivateIp(a.address))) {
        throw new Error("Ziel-Host löst auf eine private IP auf und wurde blockiert.");
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("blockiert")) throw err;
      throw new Error(`Domain ${host} konnte nicht aufgelöst werden.`);
    }
  }

  const origin = `${parsed.protocol}//${parsed.host}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let homeHtml = "";
  let isShopify = false;
  let productsToScan: Array<{ title: string; vendor: string; productType: string; bodyHtml: string }> = [];

  try {
    const homeRes = await fetch(origin, {
      signal: controller.signal,
      headers: { "User-Agent": "KredoPass-EU-Compliance-Scanner/1.0 (+https://kredopass.com)" },
    });
    homeHtml = await homeRes.text();
    isShopify =
      /cdn\.shopify\.com|Shopify\.theme|shopify-section/i.test(homeHtml) ||
      Boolean(homeRes.headers.get("x-shopid"));

    // Try Shopify public storefront catalog JSON (read-only, max 6 products)
    try {
      const prodRes = await fetch(`${origin}/products.json?limit=6`, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "KredoPass-EU-Compliance-Scanner/1.0 (+https://kredopass.com)",
        },
      });
      if (prodRes.ok) {
        const json = (await prodRes.json()) as {
          products?: Array<{
            title?: string;
            vendor?: string;
            product_type?: string;
            body_html?: string;
          }>;
        };
        if (Array.isArray(json.products) && json.products.length > 0) {
          isShopify = true;
          productsToScan = json.products.map((p) => ({
            title: p.title || "Produkt",
            vendor: p.vendor || host,
            productType: p.product_type || "",
            bodyHtml: p.body_html || "",
          }));
        }
      }
    } catch {
      // Non-Shopify or disabled /products.json — fall back to homepage scan
    }
  } finally {
    clearTimeout(timeout);
  }

  if (productsToScan.length === 0) {
    productsToScan = [
      {
        title: `Startseite (${host})`,
        vendor: host,
        productType: "Storefront",
        bodyHtml: stripHtml(homeHtml).slice(0, 12000),
      },
    ];
  }

  const withdrawalButtonDetected = /widerruf|vertrag\s+widerrufen|withdraw\s+from\s+contract/i.test(homeHtml);
  const gpsrKeywordsDetected = /hersteller|eu[- ]?verantwortliche|responsible\s+person|gpsr/i.test(homeHtml);

  return aggregateScanResults(
    origin,
    isShopify,
    withdrawalButtonDetected,
    gpsrKeywordsDetected,
    productsToScan,
    "live_fetch"
  );
}

function aggregateScanResults(
  targetUrl: string,
  isShopifyDetected: boolean,
  withdrawalButtonDetected: boolean,
  gpsrKeywordsDetected: boolean,
  products: Array<{ title: string; vendor: string; productType: string; bodyHtml: string }>,
  mode: "live_fetch" | "demo_preset"
): PublicWebScanResult {
  let scoreSum = 0;
  let empcoViolations = 0;
  let gpsrIssues = 0;
  let eudrExposedProducts = 0;
  let batteryDppProducts = 0;
  const topFindings: Array<ComplianceFindingDraft & { productTitle: string }> = [];

  for (const prod of products) {
    const scan = scanProductCompliance({
      id: "web",
      title: prod.title,
      vendor: prod.vendor,
      productType: prod.productType,
      bodyHtml: prod.bodyHtml,
      gpsr: gpsrKeywordsDetected
        ? { manufacturerName: prod.vendor, manufacturerAddress: "Auf Website erkannt", manufacturerEmail: "erkannt" }
        : {},
      eudr: {},
      dpp: {},
    });

    scoreSum += scan.score;
    if (scan.detectedEudrCommodity) eudrExposedProducts++;
    if (scan.detectedBatteryDpp) batteryDppProducts++;

    for (const f of scan.findings) {
      if (f.ruleFamily === "empco") empcoViolations++;
      if (f.ruleFamily === "gpsr") gpsrIssues++;
      topFindings.push({ ...f, productTitle: prod.title });
    }
  }

  let overallScore = products.length > 0 ? Math.round(scoreSum / products.length) : 50;
  if (!withdrawalButtonDetected) {
    overallScore = Math.max(5, overallScore - 10);
    topFindings.push({
      ruleFamily: "gpsr",
      severity: "high",
      articleRef: "EU-RL 2023/2673 (§ 356a BGB / Widerrufsbutton seit 19.06.2026)",
      matchedText: "Kein direkter Widerrufsbutton auf der Startseite erkannt",
      explanationDe:
        "EU-B2C-Shops müssen seit Juni 2026 eine leicht zugängliche elektronische Widerrufsfunktion ohne Login bereitstellen.",
      explanationEn:
        "EU B2C stores must provide a visible no-login electronic withdrawal function since June 2026.",
      suggestedRewrite: "Elektronische Widerrufsfunktion im Footer sichtbar verlinken",
      productTitle: "Storefront / Footer",
    });
  }

  const severityRank: Record<string, number> = { critical: 0, high: 1, medium: 2 };
  topFindings.sort((a, b) => (severityRank[a.severity] ?? 3) - (severityRank[b.severity] ?? 3));

  const riskLevel =
    overallScore < 45 ? "critical" : overallScore < 70 ? "high" : overallScore < 88 ? "medium" : "low";

  return {
    targetUrl,
    scannedAt: new Date().toISOString(),
    isShopifyDetected,
    productsAnalyzed: products.length,
    overallScore,
    riskLevel,
    summary: {
      empcoViolations,
      gpsrIssues,
      eudrExposedProducts,
      batteryDppProducts,
      withdrawalButtonDetected,
      gpsrKeywordsDetected,
    },
    topFindings: topFindings.slice(0, 10),
    mode,
  };
}
