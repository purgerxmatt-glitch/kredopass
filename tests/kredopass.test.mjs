import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../dist/server.js";
import { encryptSecret, decryptSecret, verifyShopifyQueryHmac } from "../dist/db/crypto.js";
import { scanProductCompliance } from "../dist/engine/complianceScanner.js";
import { extractStructuredComplianceDeterministic } from "../dist/engine/documentAgent.js";
import { runPublicWebScan } from "../dist/engine/webScanner.js";

test("1. AES-256-GCM encryption & Shopify HMAC verification", () => {
  const key = crypto.randomBytes(32);
  const enc = encryptSecret("shpat_expiring_token_2027", key);
  assert.notEqual(enc, "shpat_expiring_token_2027");
  assert.equal(decryptSecret(enc, key), "shpat_expiring_token_2027");

  const secret = "test_shopify_secret";
  const params = { code: "abc123", shop: "demo.myshopify.com", timestamp: "1735150000" };
  const msg = "code=abc123&shop=demo.myshopify.com&timestamp=1735150000";
  const hmac = crypto.createHmac("sha256", secret).update(msg).digest("hex");
  assert.equal(verifyShopifyQueryHmac({ ...params, hmac }, secret), true);
  assert.equal(verifyShopifyQueryHmac({ ...params, hmac: "0".repeat(64) }, secret), false);
});

test("2. Compliance Scanner detects EmpCo, GPSR (non-EU), EUDR, and Battery DPP", () => {
  const res = scanProductCompliance({
    id: "p1",
    title: "E-Bike Rahmenakku 500Wh aus Holz-Box",
    vendor: "Test",
    productType: "E-Bike Akku",
    bodyHtml: "<p>Unser 100% klimaneutraler Akku mit eigenem Eco-Siegel und nachhaltiger Verpackung.</p>",
    gpsr: {
      manufacturerName: "Shenzhen CellTech",
      manufacturerAddress: "Shenzhen, CN",
      manufacturerEmail: "",
      euResponsiblePerson: "",
    },
    eudr: {},
    dpp: {},
  });

  assert.equal(res.empcoStatus, "critical");
  assert.equal(res.gpsrStatus, "incomplete");
  assert.equal(res.eudrStatus, "missing_dds");
  assert.equal(res.dppStatus, "action_required");
  assert.ok(res.score < 35, `Expected low score, got ${res.score}`);
});

test("3. Deterministic EU Document Agent extracts DDS, manufacturer, certs & expiry", () => {
  const doc = extractStructuredComplianceDeterministic(
    "Manufacturer: Holzwerk GmbH\nAddress: Seeuferstraße 4, 4810 Gmunden, Austria\nEmail: office@holzwerk.eu\nDDS Ref: EU-DDS-2026-AT-994821-7\nLot: HW-2026-Q4\nCertifications: FSC Mix, EU-Bio-Siegel\nValid until: 31.12.2028"
  );
  assert.equal(doc.manufacturerName, "Holzwerk GmbH");
  assert.equal(doc.manufacturerEmail, "office@holzwerk.eu");
  assert.equal(doc.eudrDdsReference, "EU-DDS-2026-AT-994821-7");
  assert.equal(doc.eudrLotNumber, "HW-2026-Q4");
  assert.equal(doc.expiresAt, "2028-12-31");
  assert.ok(doc.certifications.length >= 1);
});

test("4. Public Web Scanner blocks SSRF private/localhost targets & works on demo presets", async () => {
  await assert.rejects(() => runPublicWebScan("http://127.0.0.1:3000"), /blockiert/i);
  await assert.rejects(() => runPublicWebScan("http://localhost:8080"), /Lokale/i);

  const demo = await runPublicWebScan("demo://kaffee-roesterei");
  assert.equal(demo.isShopifyDetected, true);
  assert.ok(demo.summary.empcoViolations >= 3);
  assert.ok(demo.summary.eudrExposedProducts >= 2);
});

test("5. Full HTTP API workflow: Overview -> EmpCo Rewrite & Undo -> Approve Evidence -> QR -> Audit ZIP", async () => {
  const { app, db } = await createApp(":memory:");
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    // Health
    const health = await fetch(`${base}/api/health`).then((r) => r.json());
    assert.equal(health.status, "ok");

    // Overview
    const ov1 = await fetch(`${base}/api/app/overview`).then((r) => r.json());
    assert.equal(ov1.products.length, 5);
    assert.equal(ov1.auditVerification.chainValid, true);

    // 1-Click EmpCo Rewrite + Undo
    const empcoFinding = ov1.findings.find((f) => f.rule_family === "empco" && f.status === "open");
    assert.ok(empcoFinding);
    const rw = await fetch(`${base}/api/app/findings/${empcoFinding.id}/apply-rewrite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }).then((r) => r.json());
    assert.equal(rw.ok, true);

    const undo = await fetch(`${base}/api/app/findings/${empcoFinding.id}/undo`, {
      method: "POST",
    }).then((r) => r.json());
    assert.equal(undo.ok, true);

    // Approve pending EUDR evidence for oak cutting board -> score must increase!
    const oakBefore = ov1.products.find((p) => p.id === "prod_demo_oak_board");
    const approve = await fetch(`${base}/api/app/evidence/ev_demo_eudr_oak/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }).then((r) => r.json());
    assert.equal(approve.ok, true);

    const ov2 = await fetch(`${base}/api/app/overview`).then((r) => r.json());
    const oakAfter = ov2.products.find((p) => p.id === "prod_demo_oak_board");
    assert.equal(oakAfter.gpsr_status, "compliant");
    assert.equal(oakAfter.eudr_status, "compliant");
    assert.ok(oakAfter.compliance_score > oakBefore.compliance_score);
    assert.equal(ov2.auditVerification.chainValid, true);

    // Supplier Magic Link public submit
    const supSubmit = await fetch(`${base}/api/supplier/demo-voltcraft-2027/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        manufacturerName: "VoltCraft EU GmbH",
        manufacturerAddress: "Industriestraße 10, 8010 Graz, Austria",
        manufacturerEmail: "compliance@voltcraft.eu",
        euResponsiblePerson: "VoltCraft EU GmbH, 8010 Graz",
      }),
    }).then((r) => r.json());
    assert.equal(supSubmit.ok, true);
    assert.ok(supSubmit.sha256.length === 64);

    // QR SVG & Public Passport Page (5 languages)
    const qrSvg = await fetch(`${base}/api/passports/kp-voltcraft-lmt-500wh/qr.svg`).then((r) => r.text());
    assert.ok(qrSvg.includes("<svg"));

    const passportHtml = await fetch(`${base}/p/kp-voltcraft-lmt-500wh?lang=de`).then((r) => r.text());
    assert.ok(passportHtml.includes("500 Wh"));
    assert.ok(passportHtml.includes("Li-Ion NMC 811"));

    // Review prompt must only become eligible after a merchant value moment
    assert.equal(ov1.reviewPrompt.eligible, false);
    assert.equal(ov2.reviewPrompt.eligible, true);

    // Mandatory Shopify App Store Legal/Docs URLs (including Swiss nDSG)
    for (const legalPath of ["/privacy", "/terms", "/docs", "/support"]) {
      const r = await fetch(`${base}${legalPath}`);
      assert.equal(r.status, 200, `Expected 200 on ${legalPath}`);
    }
    const privacyHtml = await fetch(`${base}/privacy`).then((r) => r.text());
    assert.ok(privacyHtml.includes("nDSG"));

    // Programmatic SEO/GEO Hub, Check Pages, JSON-LD, sitemap.xml, robots.txt, llms.txt
    const checkHub = await fetch(`${base}/check`).then((r) => r.text());
    assert.ok(checkHub.includes("/check/eudr-kaffee"));

    const checkEudr = await fetch(`${base}/check/eudr-kaffee`).then((r) => r.text());
    assert.ok(checkEudr.includes("application/ld+json"));
    assert.ok(checkEudr.includes("FAQPage"));
    assert.ok(checkEudr.includes("HS 0901"));

    const sitemapXml = await fetch(`${base}/sitemap.xml`).then((r) => r.text());
    assert.ok(sitemapXml.includes("<urlset"));
    assert.ok(sitemapXml.includes("/check/batteriepass-ebike"));

    const robotsTxt = await fetch(`${base}/robots.txt`).then((r) => r.text());
    assert.ok(robotsTxt.includes("Sitemap:"));
    assert.ok(robotsTxt.includes("Disallow: /api/"));

    const llmsTxt = await fetch(`${base}/llms.txt`).then((r) => r.text());
    assert.ok(llmsTxt.includes("KredoPass"));
    assert.ok(llmsTxt.includes("/empco-shopify-check"));
    assert.ok(llmsTxt.includes("/check/empco-shopify"));

    // Product-Led Growth viral check link on public passport page (DE or EN)
    assert.ok(
      passportHtml.includes("/digitaler-produktpass-shopify") ||
        passportHtml.includes("/en/shopify-eu-compliance")
    );

    // SHA-256 Tamper-Evident Audit ZIP Export
    const zipRes = await fetch(`${base}/api/app/audit-export.zip`);
    assert.equal(zipRes.status, 200);
    assert.ok((zipRes.headers.get("x-kredopass-archive-sha256") || "").length === 64);
    const zipBuf = Buffer.from(await zipRes.arrayBuffer());
    assert.equal(zipBuf.subarray(0, 2).toString("ascii"), "PK");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.close();
  }
});
