import fs from "node:fs";
import path from "node:path";
import { Router, Request, Response } from "express";
import multer from "multer";
import QRCode from "qrcode";
import { config } from "../config.js";
import { DbAdapter, appendAuditLog } from "../db/database.js";
import { randomToken, sha256Hex, verifyShopifySessionTokenJwt } from "../db/crypto.js";
import { DEMO_SHOP_DOMAIN } from "../db/seedDemo.js";
import {
  applySafeRewriteToHtml,
  rescanEntireShop,
  safeJsonParse,
  scanPersistedProduct,
} from "../engine/complianceScanner.js";
import {
  extractComplianceFromDocument,
  extractTextFromBuffer,
  matchDocumentToProducts,
} from "../engine/documentAgent.js";
import { runPublicWebScan } from "../engine/webScanner.js";
import { buildAuditZipBuffer, verifyAuditChain } from "../engine/auditVault.js";
import {
  getValidShopifyAccessToken,
  syncActiveShopifySubscription,
  syncProductComplianceMetafieldGraphQL,
  updateProductDescriptionGraphQL,
} from "../shopify/client.js";
import { PLANS, normalizePlanTier } from "../shopify/plans.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

function resolveActiveShop(req: Request): string {
  // 1. Check Shopify App Bridge Session Token (Authorization: Bearer <jwt>)
  const authHeader = String(req.headers.authorization || "");
  if (authHeader.startsWith("Bearer ") && config.shopifyApiSecret) {
    const verified = verifyShopifySessionTokenJwt(
      authHeader.slice(7).trim(),
      config.shopifyApiSecret,
      config.shopifyApiKey || undefined
    );
    if (verified?.shop) return verified.shop.toLowerCase();
  }

  // 2. Fallback for demo sandbox or explicit dev shop query param
  const qShop = String(req.query.shop || req.headers["x-kredopass-shop"] || "").trim().toLowerCase();
  if (qShop && /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(qShop)) {
    return qShop;
  }
  return DEMO_SHOP_DOMAIN;
}

export function createApiRouter(db: DbAdapter): Router {
  const router = Router();

  // Healthcheck for Docker & Hetzner monitoring
  router.get("/health", async (_req: Request, res: Response) => {
    try {
      await db.queryOne("SELECT 1 AS ok");
      res.json({
        status: "ok",
        service: "kredopass",
        version: "1.0.0",
        database: db.dialect,
        aiProvider: config.aiProvider,
        shopifyApiVersion: config.shopifyApiVersion,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({
        status: "error",
        error: err instanceof Error ? err.message : "Database unavailable",
      });
    }
  });

  // Public 30-second EU Compliance Web Scanner (Lead-Magnet)
  router.post("/public/scan", async (req: Request, res: Response) => {
    try {
      const url = String((req.body as { url?: string })?.url || "").trim();
      if (!url) {
        res.status(400).json({ error: "Bitte eine Shop-URL eingeben." });
        return;
      }
      const result = await runPublicWebScan(url);
      const scanId = `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await db.execute(
        `INSERT INTO public_scans (id, target_url, score, result_json, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [scanId, result.targetUrl, result.overallScore, JSON.stringify(result), result.scannedAt]
      );
      res.json({ id: scanId, ...result });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Scan fehlgeschlagen.",
      });
    }
  });

  // Main Embedded Admin Dashboard Payload
  router.get("/app/overview", async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      const shop = await db.queryOne<Record<string, unknown>>(
        `SELECT shop_domain, shop_name, plan_tier, subscription_id, watcher_enabled,
                inbound_vault_email, locale, token_expires_at, installed_at, updated_at
         FROM shops WHERE shop_domain = $1`,
        [shopDomain]
      );

      if (!shop) {
        res.status(404).json({ error: "Shop nicht gefunden. Bitte App installieren oder Demo nutzen." });
        return;
      }

      if (shopDomain !== DEMO_SHOP_DOMAIN) {
        try {
          const synced = await syncActiveShopifySubscription(db, shopDomain);
          if (synced) {
            shop.plan_tier = synced.planTier;
            shop.subscription_id = synced.subscriptionId;
          }
        } catch (syncErr) {
          console.warn(`[KredoPass] Subscription sync skipped for ${shopDomain}:`, syncErr);
        }
      }
      shop.plan_tier = normalizePlanTier(String(shop.plan_tier || "free"));

      const productsRaw = await db.query<Record<string, unknown>>(
        `SELECT * FROM products WHERE shop_domain = $1 ORDER BY compliance_score ASC, title ASC`,
        [shopDomain]
      );
      const products = productsRaw.map((p) => ({
        ...p,
        gpsr: safeJsonParse(String(p.gpsr_json || "{}")),
        eudr: safeJsonParse(String(p.eudr_json || "{}")),
        dpp: safeJsonParse(String(p.dpp_json || "{}")),
        passportUrl: `${config.publicPassportBaseUrl}/${p.passport_slug}`,
      }));

      const findings = await db.query<Record<string, unknown>>(
        `SELECT f.*, p.title AS product_title, p.sku AS product_sku, p.handle AS product_handle
         FROM findings f
         LEFT JOIN products p ON p.id = f.product_id
         WHERE f.shop_domain = $1
         ORDER BY
           CASE f.status WHEN 'open' THEN 0 ELSE 1 END,
           CASE f.severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 ELSE 2 END,
           f.created_at DESC`,
        [shopDomain]
      );

      const evidenceRaw = await db.query<Record<string, unknown>>(
        `SELECT id, supplier_name, filename, mime_type, sha256_hash, extracted_json,
                status, expires_at, linked_product_ids, source, created_at
         FROM evidence_documents WHERE shop_domain = $1 ORDER BY created_at DESC`,
        [shopDomain]
      );
      const evidence = evidenceRaw.map((e) => ({
        ...e,
        extracted: safeJsonParse(String(e.extracted_json || "{}")),
        linkedProductIds: JSON.parse(String(e.linked_product_ids || "[]")),
      }));

      const supplierLinksRaw = await db.query<Record<string, unknown>>(
        `SELECT * FROM supplier_links WHERE shop_domain = $1 ORDER BY created_at DESC`,
        [shopDomain]
      );
      const supplierLinks = supplierLinksRaw.map((l) => ({
        ...l,
        productIds: JSON.parse(String(l.product_ids || "[]")),
        requiredDocs: JSON.parse(String(l.required_docs || "[]")),
        portalUrl: `${config.appUrl}/supplier/${l.token}`,
      }));

      const auditVerification = await verifyAuditChain(db, shopDomain);
      const recentAuditLogs = await db.query<Record<string, unknown>>(
        `SELECT id, action, actor, entry_hash, created_at FROM audit_logs
         WHERE shop_domain = $1 ORDER BY created_at DESC LIMIT 12`,
        [shopDomain]
      );

      const openFindings = findings.filter((f) => f.status === "open");
      const avgScore =
        products.length > 0
          ? Math.round(
              products.reduce((acc, p) => acc + Number((p as Record<string, unknown>).compliance_score || 0), 0) /
                products.length
            )
          : 100;

      const valueMoments = recentAuditLogs.filter((l) =>
        ["EMPCO_REWRITE_APPLIED", "EVIDENCE_APPROVED_AND_SYNCED", "AUDIT_PACK_EXPORTED"].includes(
          String(l.action)
        )
      ).length;

      res.json({
        shop,
        isDemo: shopDomain === DEMO_SHOP_DOMAIN,
        plans: Object.values(PLANS),
        reviewPrompt: {
          eligible: valueMoments > 0,
          reviewUrl: config.shopifyAppStoreUrl,
        },
        metrics: {
          overallScore: avgScore,
          totalProducts: products.length,
          openFindingsCount: openFindings.length,
          criticalCount: openFindings.filter((f) => f.severity === "critical").length,
          empcoOpenCount: openFindings.filter((f) => f.rule_family === "empco").length,
          gpsrOpenCount: openFindings.filter((f) => f.rule_family === "gpsr").length,
          eudrOpenCount: openFindings.filter((f) => f.rule_family === "eudr").length,
          dppOpenCount: openFindings.filter((f) => f.rule_family === "dpp").length,
          pendingEvidenceCount: evidence.filter((e) => (e as Record<string, unknown>).status === "pending_review").length,
          approvedEvidenceCount: evidence.filter((e) => (e as Record<string, unknown>).status === "approved").length,
        },
        products,
        findings,
        evidence,
        supplierLinks,
        auditVerification,
        recentAuditLogs,
        systemStatus: {
          aiProvider: config.aiProvider,
          database: db.dialect,
          shopifyApiVersion: config.shopifyApiVersion,
          expiringTokensReady: true,
          zeroJsThemeExtension: true,
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Failed to load overview" });
    }
  });

  // Trigger full catalog rescan
  router.post("/app/rescan", async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      await rescanEntireShop(db, shopDomain);
      await appendAuditLog(db, shopDomain, "CATALOG_RESCANNED", "merchant", {
        triggeredAt: new Date().toISOString(),
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Rescan failed" });
    }
  });

  // 1-Click EmpCo Safe Rewrite with Undo support
  router.post("/app/findings/:id/apply-rewrite", async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      const findingId = String(req.params.id);
      const customReplacement = String((req.body as { replacement?: string })?.replacement || "").trim();

      const finding = await db.queryOne<{
        id: string;
        product_id: string;
        matched_text: string;
        suggested_rewrite: string;
        status: string;
      }>(
        `SELECT id, product_id, matched_text, suggested_rewrite, status
         FROM findings WHERE id = $1 AND shop_domain = $2`,
        [findingId, shopDomain]
      );
      if (!finding) {
        res.status(404).json({ error: "Befund nicht gefunden." });
        return;
      }

      const product = await db.queryOne<{ id: string; shopify_product_id: string; body_html: string }>(
        `SELECT id, shopify_product_id, body_html FROM products WHERE id = $1 AND shop_domain = $2`,
        [finding.product_id, shopDomain]
      );
      if (!product) {
        res.status(404).json({ error: "Produkt nicht gefunden." });
        return;
      }

      const replacement = customReplacement || finding.suggested_rewrite;
      const previousHtml = product.body_html;
      const updatedHtml = applySafeRewriteToHtml(previousHtml, finding.matched_text, replacement);

      // Push live to Shopify Admin API if store has an active OAuth token
      const liveToken = await getValidShopifyAccessToken(db, shopDomain);
      if (liveToken) {
        await updateProductDescriptionGraphQL(db, shopDomain, product.shopify_product_id, updatedHtml);
      }

      const now = new Date().toISOString();
      await db.execute(
        `UPDATE products SET body_html = $1, last_scanned_at = $2 WHERE id = $3 AND shop_domain = $4`,
        [updatedHtml, now, product.id, shopDomain]
      );
      await db.execute(
        `UPDATE findings SET status = 'fixed', previous_html = $1, suggested_rewrite = $2, updated_at = $3
         WHERE id = $4 AND shop_domain = $5`,
        [previousHtml, replacement, now, findingId, shopDomain]
      );

      await scanPersistedProduct(db, shopDomain, product.id);
      await appendAuditLog(db, shopDomain, "EMPCO_REWRITE_APPLIED", "merchant", {
        findingId,
        productId: product.id,
        replaced: finding.matched_text,
        with: replacement,
      });

      res.json({ ok: true, updatedHtml });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Rewrite failed" });
    }
  });

  // Undo 1-Click EmpCo Rewrite
  router.post("/app/findings/:id/undo", async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      const findingId = String(req.params.id);

      const finding = await db.queryOne<{ id: string; product_id: string; previous_html: string }>(
        `SELECT id, product_id, previous_html FROM findings WHERE id = $1 AND shop_domain = $2`,
        [findingId, shopDomain]
      );
      if (!finding || !finding.previous_html) {
        res.status(400).json({ error: "Keine Rückgängig-Version vorhanden." });
        return;
      }

      const product = await db.queryOne<{ shopify_product_id: string }>(
        `SELECT shopify_product_id FROM products WHERE id = $1 AND shop_domain = $2`,
        [finding.product_id, shopDomain]
      );
      const liveToken = await getValidShopifyAccessToken(db, shopDomain);
      if (liveToken && product) {
        await updateProductDescriptionGraphQL(
          db,
          shopDomain,
          product.shopify_product_id,
          finding.previous_html
        );
      }

      const now = new Date().toISOString();
      await db.execute(
        `UPDATE products SET body_html = $1, last_scanned_at = $2 WHERE id = $3 AND shop_domain = $4`,
        [finding.previous_html, now, finding.product_id, shopDomain]
      );
      await db.execute(
        `DELETE FROM findings WHERE id = $1 AND shop_domain = $2`,
        [findingId, shopDomain]
      );

      await scanPersistedProduct(db, shopDomain, finding.product_id);
      await appendAuditLog(db, shopDomain, "EMPCO_REWRITE_UNDONE", "merchant", {
        findingId,
        productId: finding.product_id,
      });

      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Undo failed" });
    }
  });

  // Substantiate an EmpCo claim by linking an approved supplier certificate
  router.post("/app/findings/:id/substantiate", async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      const findingId = String(req.params.id);
      const evidenceId = String((req.body as { evidenceId?: string })?.evidenceId || "");

      const finding = await db.queryOne<{ id: string; product_id: string; matched_text: string }>(
        `SELECT id, product_id, matched_text FROM findings WHERE id = $1 AND shop_domain = $2`,
        [findingId, shopDomain]
      );
      if (!finding) {
        res.status(404).json({ error: "Befund nicht gefunden." });
        return;
      }

      const now = new Date().toISOString();
      await db.execute(
        `UPDATE findings SET status = 'substantiated', evidence_id = $1, updated_at = $2
         WHERE id = $3 AND shop_domain = $4`,
        [evidenceId || null, now, findingId, shopDomain]
      );
      await scanPersistedProduct(db, shopDomain, finding.product_id);
      await appendAuditLog(db, shopDomain, "EMPCO_CLAIM_SUBSTANTIATED", "merchant", {
        findingId,
        productId: finding.product_id,
        evidenceId,
        claim: finding.matched_text,
      });

      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Substantiation failed" });
    }
  });

  // Upload Supplier PDF/Document -> AI Extraction Agent -> Auto Product Matching
  router.post("/app/evidence/upload", upload.single("file"), async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      const body = req.body as {
        supplierName?: string;
        pastedText?: string;
        linkedProductId?: string;
      };

      let filename = "lieferanten-nachweis.txt";
      let mimeType = "text/plain";
      let buffer: Buffer;

      if (req.file) {
        filename = req.file.originalname || "document.pdf";
        mimeType = req.file.mimetype || "application/pdf";
        buffer = req.file.buffer;
      } else if (body.pastedText && body.pastedText.trim().length >= 10) {
        filename = `nachweis_${Date.now()}.txt`;
        buffer = Buffer.from(body.pastedText.trim(), "utf8");
      } else {
        res.status(400).json({ error: "Bitte eine PDF-/Textdatei hochladen oder Dokumententext einfügen." });
        return;
      }

      const docId = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const hash = sha256Hex(buffer);

      // Persist file to EU local/volume storage
      fs.mkdirSync(config.uploadDir, { recursive: true });
      const safeName = `${docId}_${path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const filePath = path.join(config.uploadDir, safeName);
      fs.writeFileSync(filePath, buffer);

      const rawText = extractTextFromBuffer(buffer, mimeType, filename);
      const extracted = await extractComplianceFromDocument(rawText);

      const catalog = await db.query<{
        id: string;
        title: string;
        vendor: string;
        product_type: string;
        sku: string;
      }>(`SELECT id, title, vendor, product_type, sku FROM products WHERE shop_domain = $1`, [
        shopDomain,
      ]);

      let linkedProductIds = body.linkedProductId
        ? [body.linkedProductId]
        : matchDocumentToProducts(extracted, rawText, catalog);
      if (linkedProductIds.length === 0 && catalog.length > 0) {
        linkedProductIds = [catalog[0].id];
      }

      const supplierName = body.supplierName?.trim() || extracted.manufacturerName || "Unbekannter Lieferant";
      const now = new Date().toISOString();

      await db.execute(
        `INSERT INTO evidence_documents (
          id, shop_domain, supplier_name, filename, mime_type, file_path, sha256_hash,
          raw_text, extracted_json, status, expires_at, linked_product_ids, source, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending_review',$10,$11,'upload',$12)`,
        [
          docId,
          shopDomain,
          supplierName,
          filename,
          mimeType,
          filePath,
          hash,
          rawText,
          JSON.stringify(extracted),
          extracted.expiresAt || null,
          JSON.stringify(linkedProductIds),
          now,
        ]
      );

      await appendAuditLog(db, shopDomain, "EVIDENCE_EXTRACTED_BY_AGENT", "kredopass_doc_agent", {
        docId,
        filename,
        sha256: hash,
        engine: extracted.extractionEngine,
        matchedProducts: linkedProductIds,
      });

      res.status(201).json({
        id: docId,
        filename,
        supplierName,
        sha256: hash,
        extracted,
        linkedProductIds,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Upload & extraction failed" });
    }
  });

  // Human-in-the-loop 1-Click Approve & Sync to Product + Shopify Metafields
  router.post("/app/evidence/:id/approve", async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      const docId = String(req.params.id);
      const overrideProductIds = (req.body as { productIds?: string[] })?.productIds;

      const doc = await db.queryOne<{
        id: string;
        supplier_name: string;
        extracted_json: string;
        linked_product_ids: string;
        sha256_hash: string;
      }>(
        `SELECT id, supplier_name, extracted_json, linked_product_ids, sha256_hash
         FROM evidence_documents WHERE id = $1 AND shop_domain = $2`,
        [docId, shopDomain]
      );
      if (!doc) {
        res.status(404).json({ error: "Nachweis-Dokument nicht gefunden." });
        return;
      }

      const extracted = safeJsonParse(doc.extracted_json);
      const targetIds: string[] =
        Array.isArray(overrideProductIds) && overrideProductIds.length > 0
          ? overrideProductIds
          : JSON.parse(doc.linked_product_ids || "[]");

      const liveToken = await getValidShopifyAccessToken(db, shopDomain);
      const now = new Date().toISOString();

      for (const pid of targetIds) {
        const prod = await db.queryOne<{
          id: string;
          shopify_product_id: string;
          gpsr_json: string;
          eudr_json: string;
          dpp_json: string;
          passport_slug: string;
        }>(
          `SELECT id, shopify_product_id, gpsr_json, eudr_json, dpp_json, passport_slug
           FROM products WHERE id = $1 AND shop_domain = $2`,
          [pid, shopDomain]
        );
        if (!prod) continue;

        const gpsr = safeJsonParse(prod.gpsr_json);
        const eudr = safeJsonParse(prod.eudr_json);
        const dpp = safeJsonParse(prod.dpp_json);

        if (extracted.manufacturerName) gpsr.manufacturerName = extracted.manufacturerName;
        if (extracted.manufacturerAddress) gpsr.manufacturerAddress = extracted.manufacturerAddress;
        if (extracted.manufacturerEmail) gpsr.manufacturerEmail = extracted.manufacturerEmail;
        if (extracted.euResponsiblePerson) gpsr.euResponsiblePerson = extracted.euResponsiblePerson;
        if (extracted.safetyWarnings) gpsr.safetyWarnings = extracted.safetyWarnings;
        if (gpsr.manufacturerName && gpsr.manufacturerAddress) gpsr.verified = true;

        if (extracted.eudrDdsReference) {
          eudr.applicable = true;
          eudr.ddsReference = extracted.eudrDdsReference;
          eudr.status = "compliant";
        }
        if (extracted.eudrOriginCountry) eudr.originCountry = extracted.eudrOriginCountry;
        if (extracted.eudrLotNumber) eudr.lotNumber = extracted.eudrLotNumber;

        if (extracted.batteryCapacityWh) dpp.capacityWh = extracted.batteryCapacityWh;
        if (extracted.batteryChemistry) dpp.chemistry = extracted.batteryChemistry;
        if (extracted.carbonFootprintKgCo2e) dpp.carbonFootprintKgCo2e = extracted.carbonFootprintKgCo2e;
        if (Array.isArray(extracted.certifications) && extracted.certifications.length > 0) {
          dpp.certifications = extracted.certifications.join(", ");
        }

        await db.execute(
          `UPDATE products SET gpsr_json = $1, eudr_json = $2, dpp_json = $3, last_scanned_at = $4
           WHERE id = $5 AND shop_domain = $6`,
          [JSON.stringify(gpsr), JSON.stringify(eudr), JSON.stringify(dpp), now, pid, shopDomain]
        );

        await scanPersistedProduct(db, shopDomain, pid);

        if (liveToken) {
          await syncProductComplianceMetafieldGraphQL(db, shopDomain, prod.shopify_product_id, {
            gpsr,
            eudr,
            dpp,
            passportUrl: `${config.publicPassportBaseUrl}/${prod.passport_slug}`,
            verifiedAt: now,
            evidenceHash: doc.sha256_hash,
          });
        }
      }

      await db.execute(
        `UPDATE evidence_documents SET status = 'approved', linked_product_ids = $1
         WHERE id = $2 AND shop_domain = $3`,
        [JSON.stringify(targetIds), docId, shopDomain]
      );

      await appendAuditLog(db, shopDomain, "EVIDENCE_APPROVED_AND_SYNCED", "merchant", {
        docId,
        sha256: doc.sha256_hash,
        syncedProducts: targetIds,
      });

      res.json({ ok: true, syncedProducts: targetIds });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Approve failed" });
    }
  });

  // Reject pending document
  router.post("/app/evidence/:id/reject", async (req: Request, res: Response) => {
    const shopDomain = resolveActiveShop(req);
    const docId = String(req.params.id);
    await db.execute(
      `UPDATE evidence_documents SET status = 'rejected' WHERE id = $1 AND shop_domain = $2`,
      [docId, shopDomain]
    );
    await appendAuditLog(db, shopDomain, "EVIDENCE_REJECTED", "merchant", { docId });
    res.json({ ok: true });
  });

  // Generate No-Login Supplier Magic Link
  router.post("/app/supplier-links", async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      const { supplierName, supplierEmail, productIds, requiredDocs } = req.body as {
        supplierName?: string;
        supplierEmail?: string;
        productIds?: string[];
        requiredDocs?: string[];
      };

      if (!supplierName?.trim()) {
        res.status(400).json({ error: "Bitte Lieferantenname angeben." });
        return;
      }

      const token = randomToken(18);
      const now = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();

      await db.execute(
        `INSERT INTO supplier_links (
          token, shop_domain, supplier_name, supplier_email, product_ids, required_docs,
          status, expires_at, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,'active',$7,$8)`,
        [
          token,
          shopDomain,
          supplierName.trim(),
          (supplierEmail || "").trim(),
          JSON.stringify(Array.isArray(productIds) ? productIds : []),
          JSON.stringify(
            Array.isArray(requiredDocs) && requiredDocs.length > 0
              ? requiredDocs
              : ["GPSR Hersteller & EU-Verantwortlicher", "EUDR DDS-Referenznummer", "Öko-/Material-Zertifikat"]
          ),
          expiresAt,
          now,
        ]
      );

      await appendAuditLog(db, shopDomain, "SUPPLIER_MAGIC_LINK_CREATED", "merchant", {
        supplierName: supplierName.trim(),
        tokenPrefix: token.slice(0, 8),
      });

      res.status(201).json({
        token,
        portalUrl: `${config.appUrl}/supplier/${token}`,
        expiresAt,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Could not create supplier link" });
    }
  });

  // Public Supplier Portal Data (No Login Required)
  router.get("/supplier/:token", async (req: Request, res: Response) => {
    const token = String(req.params.token);
    const link = await db.queryOne<Record<string, unknown>>(
      `SELECT * FROM supplier_links WHERE token = $1`,
      [token]
    );
    if (!link) {
      res.status(404).json({ error: "Ungültiger oder abgelaufener Lieferanten-Link." });
      return;
    }

    const shop = await db.queryOne<{ shop_name: string; shop_domain: string }>(
      `SELECT shop_name, shop_domain FROM shops WHERE shop_domain = $1`,
      [link.shop_domain]
    );
    const productIds: string[] = JSON.parse(String(link.product_ids || "[]"));
    const products = [];
    for (const pid of productIds) {
      const p = await db.queryOne<{ id: string; title: string; sku: string; gtin: string }>(
        `SELECT id, title, sku, gtin FROM products WHERE id = $1`,
        [pid]
      );
      if (p) products.push(p);
    }

    res.json({
      token,
      status: link.status,
      supplierName: link.supplier_name,
      shopName: shop?.shop_name || link.shop_domain,
      requiredDocs: JSON.parse(String(link.required_docs || "[]")),
      products,
      expiresAt: link.expires_at,
    });
  });

  // Public Supplier Portal Submission (Structured Fields + Optional Certificate PDF)
  router.post("/supplier/:token/submit", upload.single("file"), async (req: Request, res: Response) => {
    try {
      const token = String(req.params.token);
      const link = await db.queryOne<{
        token: string;
        shop_domain: string;
        supplier_name: string;
        product_ids: string;
      }>(`SELECT token, shop_domain, supplier_name, product_ids FROM supplier_links WHERE token = $1`, [
        token,
      ]);
      if (!link) {
        res.status(404).json({ error: "Lieferanten-Link nicht gefunden." });
        return;
      }

      const body = req.body as Record<string, string>;
      const structuredSummary = [
        body.manufacturerName ? `Manufacturer: ${body.manufacturerName}` : "",
        body.manufacturerAddress ? `Address: ${body.manufacturerAddress}` : "",
        body.manufacturerEmail ? `Email: ${body.manufacturerEmail}` : "",
        body.euResponsiblePerson ? `EU Responsible Person: ${body.euResponsiblePerson}` : "",
        body.eudrDdsReference ? `DDS Ref: ${body.eudrDdsReference}` : "",
        body.eudrOriginCountry ? `Origin: ${body.eudrOriginCountry}` : "",
        body.eudrLotNumber ? `Lot: ${body.eudrLotNumber}` : "",
        body.safetyWarnings ? `Safety: ${body.safetyWarnings}` : "",
        body.certifications ? `Certifications: ${body.certifications}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      let fileText = "";
      let filePath = "";
      let filename = `supplier_submission_${Date.now()}.txt`;
      let mimeType = "text/plain";
      let hashInput: Buffer = Buffer.from(structuredSummary, "utf8");

      const docId = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      if (req.file) {
        filename = req.file.originalname || "supplier_certificate.pdf";
        mimeType = req.file.mimetype || "application/pdf";
        hashInput = req.file.buffer;
        fs.mkdirSync(config.uploadDir, { recursive: true });
        const safeName = `${docId}_${path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        filePath = path.join(config.uploadDir, safeName);
        fs.writeFileSync(filePath, req.file.buffer);
        fileText = extractTextFromBuffer(req.file.buffer, mimeType, filename);
      }

      const combinedText = `${structuredSummary}\n${fileText}`.trim();
      const extracted = await extractComplianceFromDocument(combinedText);

      // Prefer explicit supplier-typed form inputs over regex guesses
      if (body.manufacturerName) extracted.manufacturerName = body.manufacturerName;
      if (body.manufacturerAddress) extracted.manufacturerAddress = body.manufacturerAddress;
      if (body.manufacturerEmail) extracted.manufacturerEmail = body.manufacturerEmail;
      if (body.euResponsiblePerson) extracted.euResponsiblePerson = body.euResponsiblePerson;
      if (body.eudrDdsReference) extracted.eudrDdsReference = body.eudrDdsReference;
      if (body.eudrOriginCountry) extracted.eudrOriginCountry = body.eudrOriginCountry;
      if (body.eudrLotNumber) extracted.eudrLotNumber = body.eudrLotNumber;
      if (body.safetyWarnings) extracted.safetyWarnings = body.safetyWarnings;
      if (body.expiresAt) extracted.expiresAt = body.expiresAt;

      const hash = sha256Hex(hashInput);
      const now = new Date().toISOString();

      await db.execute(
        `INSERT INTO evidence_documents (
          id, shop_domain, supplier_name, filename, mime_type, file_path, sha256_hash,
          raw_text, extracted_json, status, expires_at, linked_product_ids, source, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending_review',$10,$11,'magic_link',$12)`,
        [
          docId,
          link.shop_domain,
          body.manufacturerName || link.supplier_name,
          filename,
          mimeType,
          filePath,
          hash,
          combinedText,
          JSON.stringify(extracted),
          extracted.expiresAt || null,
          link.product_ids,
          now,
        ]
      );

      await db.execute(`UPDATE supplier_links SET status = 'submitted' WHERE token = $1`, [token]);
      await appendAuditLog(db, link.shop_domain, "SUPPLIER_PORTAL_SUBMITTED", link.supplier_name, {
        docId,
        sha256: hash,
        tokenPrefix: token.slice(0, 8),
      });

      res.status(201).json({
        ok: true,
        docId,
        sha256: hash,
        message: "Vielen Dank! Ihre Compliance-Daten wurden sicher übermittelt und mit SHA-256 protokolliert.",
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Übermittlung fehlgeschlagen." });
    }
  });

  // Inbound Email Vault Webhook (receives forwarded supplier PDFs for docs-<shop>@docs.kredopass.com)
  router.post("/inbound-email", async (req: Request, res: Response) => {
    const secret = String(req.headers["x-kredopass-inbound-secret"] || "");
    if (secret !== config.inboundWebhookSecret) {
      res.status(401).json({ error: "Invalid inbound webhook secret" });
      return;
    }

    const { to, from, subject, text, attachmentBase64, attachmentName } = req.body as {
      to?: string;
      from?: string;
      subject?: string;
      text?: string;
      attachmentBase64?: string;
      attachmentName?: string;
    };

    const shopRow = await db.queryOne<{ shop_domain: string }>(
      `SELECT shop_domain FROM shops WHERE LOWER(inbound_vault_email) = LOWER($1)`,
      [(to || "").trim()]
    );
    if (!shopRow) {
      res.status(404).json({ error: "Unknown vault inbox address" });
      return;
    }

    const buffer = attachmentBase64
      ? Buffer.from(attachmentBase64, "base64")
      : Buffer.from(`${subject || ""}\n${text || ""}`, "utf8");
    const filename = attachmentName || `email_${Date.now()}.txt`;
    const rawText = extractTextFromBuffer(buffer, "application/pdf", filename) || text || "";
    const extracted = await extractComplianceFromDocument(rawText);

    const catalog = await db.query<{
      id: string;
      title: string;
      vendor: string;
      product_type: string;
      sku: string;
    }>(`SELECT id, title, vendor, product_type, sku FROM products WHERE shop_domain = $1`, [
      shopRow.shop_domain,
    ]);
    const matchedIds = matchDocumentToProducts(extracted, rawText, catalog);
    const docId = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const hash = sha256Hex(buffer);

    await db.execute(
      `INSERT INTO evidence_documents (
        id, shop_domain, supplier_name, filename, mime_type, file_path, sha256_hash,
        raw_text, extracted_json, status, expires_at, linked_product_ids, source, created_at
      ) VALUES ($1,$2,$3,$4,'application/pdf','',$5,$6,$7,'pending_review',$8,$9,'email_inbox',$10)`,
      [
        docId,
        shopRow.shop_domain,
        extracted.manufacturerName || from || "E-Mail Lieferant",
        filename,
        hash,
        rawText,
        JSON.stringify(extracted),
        extracted.expiresAt || null,
        JSON.stringify(matchedIds),
        new Date().toISOString(),
      ]
    );

    await appendAuditLog(db, shopRow.shop_domain, "INBOUND_EMAIL_EXTRACTED", "kredopass_mail_agent", {
      docId,
      from,
      matchedIds,
    });
    res.status(201).json({ ok: true, docId, matchedIds });
  });

  // Printable SVG & PNG QR Codes for Packaging Print (GS1 Digital Link style URL)
  router.get("/passports/:slug/qr.svg", async (req: Request, res: Response) => {
    const slug = String(req.params.slug);
    const url = `${config.publicPassportBaseUrl}/${encodeURIComponent(slug)}`;
    const svg = await QRCode.toString(url, {
      type: "svg",
      margin: 2,
      width: 280,
      color: { dark: "#111827", light: "#FFFFFF" },
    });
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(svg);
  });

  router.get("/passports/:slug/qr.png", async (req: Request, res: Response) => {
    const slug = String(req.params.slug);
    const url = `${config.publicPassportBaseUrl}/${encodeURIComponent(slug)}`;
    const png = await QRCode.toBuffer(url, {
      type: "png",
      margin: 2,
      width: 512,
      color: { dark: "#111827", light: "#FFFFFF" },
    });
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Content-Disposition", `attachment; filename="${slug}-qr.png"`);
    res.send(png);
  });

  // Download SHA-256 Tamper-Evident Audit ZIP Pack
  router.get("/app/audit-export.zip", async (req: Request, res: Response) => {
    try {
      const shopDomain = resolveActiveShop(req);
      const pack = await buildAuditZipBuffer(db, shopDomain);
      await appendAuditLog(db, shopDomain, "AUDIT_PACK_EXPORTED", "merchant", {
        filename: pack.filename,
        archiveSha256: pack.archiveSha256,
      });
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="${pack.filename}"`);
      res.setHeader("X-KredoPass-Archive-SHA256", pack.archiveSha256);
      res.send(pack.buffer);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Export failed" });
    }
  });

  // Settings update (Watcher toggle / Locale)
  router.post("/app/settings", async (req: Request, res: Response) => {
    const shopDomain = resolveActiveShop(req);
    const { watcherEnabled, locale } = req.body as { watcherEnabled?: boolean; locale?: string };
    const now = new Date().toISOString();

    if (typeof watcherEnabled === "boolean") {
      await db.execute(`UPDATE shops SET watcher_enabled = $1, updated_at = $2 WHERE shop_domain = $3`, [
        watcherEnabled ? 1 : 0,
        now,
        shopDomain,
      ]);
    }
    if (locale && (locale === "de" || locale === "en")) {
      await db.execute(`UPDATE shops SET locale = $1, updated_at = $2 WHERE shop_domain = $3`, [
        locale,
        now,
        shopDomain,
      ]);
    }

    await appendAuditLog(db, shopDomain, "SETTINGS_UPDATED", "merchant", { watcherEnabled, locale });
    res.json({ ok: true });
  });

  return router;
}
