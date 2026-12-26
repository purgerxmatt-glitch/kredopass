import fs from "node:fs";
import path from "node:path";
import { Writable } from "node:stream";
import archiver from "archiver";
import { DbAdapter } from "../db/database.js";
import { computeAuditHash, sha256Hex } from "../db/crypto.js";
import { safeJsonParse } from "./complianceScanner.js";

export interface AuditChainVerification {
  totalEntries: number;
  chainValid: boolean;
  latestHash: string;
}

export async function verifyAuditChain(
  db: DbAdapter,
  shopDomain: string
): Promise<AuditChainVerification> {
  const rows = await db.query<{
    id: string;
    shop_domain: string;
    action: string;
    actor: string;
    payload_json: string;
    prev_hash: string;
    entry_hash: string;
    created_at: string;
  }>(
    `SELECT id, shop_domain, action, actor, payload_json, prev_hash, entry_hash, created_at
     FROM audit_logs WHERE shop_domain = $1 ORDER BY created_at ASC, id ASC`,
    [shopDomain]
  );

  let expectedPrev = "GENESIS_00000000000000000000000000000000";
  let valid = true;

  for (const row of rows) {
    const recomputed = computeAuditHash(
      expectedPrev,
      row.shop_domain,
      row.action,
      row.actor,
      row.payload_json,
      row.created_at
    );
    if (row.prev_hash !== expectedPrev || row.entry_hash !== recomputed) {
      valid = false;
      break;
    }
    expectedPrev = row.entry_hash;
  }

  return {
    totalEntries: rows.length,
    chainValid: valid,
    latestHash: rows.length > 0 ? rows[rows.length - 1].entry_hash : expectedPrev,
  };
}

function escapeCsv(val: unknown): string {
  const str = String(val ?? "");
  if (/[;"\n\r,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Builds a tamper-evident SHA-256 Audit ZIP archive for EU authorities, customs (EUDR), or legal counsel.
 */
export async function buildAuditZipBuffer(db: DbAdapter, shopDomain: string): Promise<{
  buffer: Buffer;
  archiveSha256: string;
  filename: string;
}> {
  const shop = await db.queryOne<{ shop_name: string; plan_tier: string }>(
    `SELECT shop_name, plan_tier FROM shops WHERE shop_domain = $1`,
    [shopDomain]
  );
  const products = await db.query<Record<string, unknown>>(
    `SELECT * FROM products WHERE shop_domain = $1 ORDER BY title ASC`,
    [shopDomain]
  );
  const findings = await db.query<Record<string, unknown>>(
    `SELECT * FROM findings WHERE shop_domain = $1 ORDER BY created_at DESC`,
    [shopDomain]
  );
  const evidence = await db.query<Record<string, unknown>>(
    `SELECT * FROM evidence_documents WHERE shop_domain = $1 ORDER BY created_at DESC`,
    [shopDomain]
  );
  const auditLogs = await db.query<Record<string, unknown>>(
    `SELECT * FROM audit_logs WHERE shop_domain = $1 ORDER BY created_at ASC`,
    [shopDomain]
  );
  const verification = await verifyAuditChain(db, shopDomain);

  // 1. Build Excel-compatible UTF-8 BOM CSV (semicolon separated for DACH Excel)
  const csvHeader = [
    "Product ID",
    "Title",
    "SKU",
    "GTIN",
    "Score",
    "EmpCo Status",
    "GPSR Status",
    "EUDR Status",
    "DPP Status",
    "Manufacturer",
    "EU Responsible Person",
    "EUDR DDS Ref",
    "Passport Slug",
  ].join(";");

  const csvRows = products.map((p) => {
    const gpsr = safeJsonParse(String(p.gpsr_json || "{}"));
    const eudr = safeJsonParse(String(p.eudr_json || "{}"));
    return [
      p.id,
      p.title,
      p.sku,
      p.gtin,
      p.compliance_score,
      p.empco_status,
      p.gpsr_status,
      p.eudr_status,
      p.dpp_status,
      gpsr.manufacturerName || "",
      gpsr.euResponsiblePerson || "",
      eudr.ddsReference || "",
      p.passport_slug || "",
    ]
      .map(escapeCsv)
      .join(";");
  });
  const csvContent = `\uFEFF${csvHeader}\n${csvRows.join("\n")}\n`;

  // 2. Build printable A4 HTML Audit Report
  const generatedAt = new Date().toISOString();
  const avgScore =
    products.length > 0
      ? Math.round(products.reduce((acc, p) => acc + Number(p.compliance_score || 0), 0) / products.length)
      : 0;

  const htmlReport = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8" />
<title>KredoPass EU Compliance Audit Report — ${escapeHtml(shopDomain)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111827; margin: 40px; line-height: 1.5; }
  h1, h2 { color: #0F6B4E; }
  .meta { background: #F7F7F4; border: 1px solid #E2E4DF; padding: 16px; border-radius: 8px; margin-bottom: 24px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0 28px; font-size: 13px; }
  th, td { border: 1px solid #E2E4DF; padding: 8px 10px; text-align: left; }
  th { background: #F0F3F0; }
  code { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11px; }
  .disclaimer { font-size: 12px; color: #4B5563; border-top: 1px solid #E2E4DF; padding-top: 12px; margin-top: 32px; }
</style>
</head>
<body>
  <h1>KredoPass — EU Compliance &amp; Nachweis-Auditpaket</h1>
  <div class="meta">
    <strong>Shop:</strong> ${escapeHtml(shop?.shop_name || shopDomain)} (${escapeHtml(shopDomain)})<br/>
    <strong>Erstellt am (UTC):</strong> ${escapeHtml(generatedAt)}<br/>
    <strong>Gesamt-Compliance-Score:</strong> ${avgScore} / 100 (${products.length} Produkte)<br/>
    <strong>SHA-256 Hash-Chain Integrität:</strong> ${verification.chainValid ? "VERIFIZIERT" : "FEHLER"} (${verification.totalEntries} Protokolleinträge)<br/>
    <strong>Letzter Chain-Hash:</strong> <code>${escapeHtml(verification.latestHash)}</code>
  </div>

  <h2>1. Produkt-Übersicht (EmpCo / GPSR / EUDR / DPP)</h2>
  <table>
    <thead><tr><th>Produkt</th><th>SKU</th><th>Score</th><th>EmpCo</th><th>GPSR</th><th>EUDR</th><th>DPP</th></tr></thead>
    <tbody>
      ${products
        .map(
          (p) =>
            `<tr><td>${escapeHtml(p.title)}</td><td>${escapeHtml(p.sku)}</td><td>${escapeHtml(p.compliance_score)}</td><td>${escapeHtml(p.empco_status)}</td><td>${escapeHtml(p.gpsr_status)}</td><td>${escapeHtml(p.eudr_status)}</td><td>${escapeHtml(p.dpp_status)}</td></tr>`
        )
        .join("")}
    </tbody>
  </table>

  <h2>2. Archivierte Lieferanten-Nachweise (5-Jahres-Dokumentation)</h2>
  <table>
    <thead><tr><th>Dokument</th><th>Lieferant</th><th>Status</th><th>Gültig bis</th><th>SHA-256 Dokument-Hash</th></tr></thead>
    <tbody>
      ${evidence
        .map(
          (e) =>
            `<tr><td>${escapeHtml(e.filename)}</td><td>${escapeHtml(e.supplier_name)}</td><td>${escapeHtml(e.status)}</td><td>${escapeHtml(e.expires_at || "-")}</td><td><code>${escapeHtml(String(e.sha256_hash || "").slice(0, 24))}…</code></td></tr>`
        )
        .join("")}
    </tbody>
  </table>

  <div class="disclaimer">
    Hinweis: Dieses Auditpaket wurde technisch durch KredoPass erstellt und dokumentiert gespeicherte Produkt- und Lieferantendaten mit kryptografischen SHA-256-Prüfsummen. Es ersetzt keine individuelle Rechtsberatung.
  </div>
</body>
</html>`;

  // 3. Assemble ZIP archive in memory
  const chunks: Buffer[] = [];
  const collector = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      cb();
    },
  });

  const archive = archiver("zip", { zlib: { level: 9 } });
  const done = new Promise<void>((resolve, reject) => {
    collector.on("finish", resolve);
    archive.on("error", reject);
  });

  archive.pipe(collector);
  archive.append(htmlReport, { name: "00_AUDIT_SUMMARY_REPORT.html" });
  archive.append(csvContent, { name: "01_PRODUCTS_COMPLIANCE.csv" });
  archive.append(
    JSON.stringify({ generatedAt, shopDomain, verification, entries: auditLogs }, null, 2),
    { name: "02_HASH_CHAIN_PROOF.json" }
  );
  archive.append(
    JSON.stringify({ generatedAt, shopDomain, findings, evidence }, null, 2),
    { name: "03_EVIDENCE_AND_FINDINGS.json" }
  );

  // Include uploaded binary proof files when present on disk
  for (const e of evidence) {
    const fp = String(e.file_path || "");
    if (fp && fs.existsSync(fp)) {
      const safeName = path.basename(String(e.filename || "document.pdf")).replace(/[^a-zA-Z0-9._-]/g, "_");
      archive.file(fp, { name: `evidence/${safeName}` });
    }
  }

  await archive.finalize();
  await done;

  const buffer = Buffer.concat(chunks);
  const archiveSha256 = sha256Hex(buffer);
  const dateStamp = generatedAt.slice(0, 10);
  const safeShop = shopDomain.replace(/[^a-z0-9-]/gi, "_");

  return {
    buffer,
    archiveSha256,
    filename: `KredoPass_Audit_${safeShop}_${dateStamp}.zip`,
  };
}
