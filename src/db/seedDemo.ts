import { DbAdapter, appendAuditLog } from "./database.js";
import { sha256Hex } from "./crypto.js";
import { config } from "../config.js";

export const DEMO_SHOP_DOMAIN = "alpenwerk-demo.myshopify.com";

export interface DemoSeedProduct {
  id: string;
  shopifyProductId: string;
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  sku: string;
  gtin: string;
  bodyHtml: string;
  gpsr: Record<string, unknown>;
  eudr: Record<string, unknown>;
  dpp: Record<string, unknown>;
  passportSlug: string;
}

export const DEMO_PRODUCTS: DemoSeedProduct[] = [
  {
    id: "prod_demo_coffee",
    shopifyProductId: "gid://shopify/Product/901001",
    handle: "bio-espresso-alpenroestung-1kg",
    title: "Bio-Espresso Alpenröstung 1kg (Ganze Bohne)",
    vendor: "AlpenRösterei GmbH",
    productType: "Kaffee & Espresso",
    sku: "AR-ESP-1000",
    gtin: "4260991234012",
    bodyHtml:
      "<p>Unser <strong>100% klimaneutraler</strong> und <strong>umweltfreundlicher</strong> Bio-Espresso aus nachhaltigem Anbau im Hochland von Kolumbien. Verpackt in unserer grünen Öko-Verpackung.</p>",
    gpsr: {
      manufacturerName: "AlpenRösterei GmbH",
      manufacturerAddress: "Röstergasse 14, 6020 Innsbruck, Österreich",
      manufacturerEmail: "quality@alpenroesterei.example",
      euResponsiblePerson: "AlpenRösterei GmbH (EU-Hersteller)",
      safetyWarnings: "Trocken und lichtgeschützt lagern.",
      verified: true,
    },
    eudr: {
      applicable: true,
      commodity: "Kaffee (HS 0901)",
      ddsReference: "",
      originCountry: "Kolumbien",
      lotNumber: "LOT-2026-CO-88",
      status: "missing_dds",
    },
    dpp: {
      applicable: false,
      category: "food_beverage",
      materials: "100% Arabica Kaffeebohnen (Kolumbien)",
    },
    passportSlug: "kp-alpenroestung-espresso-1kg",
  },
  {
    id: "prod_demo_ebike_battery",
    shopifyProductId: "gid://shopify/Product/901002",
    handle: "ebike-ersatzakku-500wh-lithium",
    title: "E-Bike Rahmenakku 500Wh 36V (LMT Lithium-Ionen)",
    vendor: "VoltCraft Mobility",
    productType: "E-Bike Akku / Batterie",
    sku: "VC-BAT-500",
    gtin: "4260991234029",
    bodyHtml:
      "<p>Leistungsstarker <strong>E-Bike Akku (500 Wh, LMT)</strong> für maximale Reichweite. <strong>Umweltschonend</strong> gefertigt mit langer Lebensdauer.</p>",
    gpsr: {
      manufacturerName: "Shenzhen CellTech Co., Ltd.",
      manufacturerAddress: "No. 88 High-Tech Road, Shenzhen, CN",
      manufacturerEmail: "",
      euResponsiblePerson: "",
      safetyWarnings: "Nicht öffnen, vor Hitze >50°C schützen, nur mit geprüftem Ladegerät laden.",
      verified: false,
    },
    eudr: {
      applicable: false,
      status: "not_applicable",
    },
    dpp: {
      applicable: true,
      mandatoryDate: "2027-02-18",
      category: "lmt_battery",
      batteryCategory: "LMT (Light Means of Transport — E-Bike)",
      capacityWh: "500 Wh",
      nominalVoltage: "36 V",
      chemistry: "Li-Ion NMC 811",
      carbonFootprintKgCo2e: "48.2 kg CO2e / Batterie",
      recycledContentCobaltPct: "16%",
      recycledContentLithiumPct: "6%",
      serialBatch: "VC2026-Q4-B09",
      expectedLifetimeCycles: "1.000 Ladezyklen (80% SoH)",
      manufacturerId: "DE-BATT-2026-0912",
    },
    passportSlug: "kp-voltcraft-lmt-500wh",
  },
  {
    id: "prod_demo_oak_board",
    shopifyProductId: "gid://shopify/Product/901003",
    handle: "massivholz-schneidebrett-eiche",
    title: "Massivholz Schneidebrett Eiche Handgefertigt",
    vendor: "Holzwerk Salzkammergut",
    productType: "Holzwaren & Küche",
    sku: "HW-OAK-42",
    gtin: "4260991234036",
    bodyHtml:
      "<p>Gefertigt aus europäischer Eiche. <strong>100% nachhaltig</strong> und <strong>CO2-neutral</strong> produziert mit unserem eigenen Eco-Siegel.</p>",
    gpsr: {
      manufacturerName: "",
      manufacturerAddress: "",
      manufacturerEmail: "",
      euResponsiblePerson: "",
      safetyWarnings: "",
      verified: false,
    },
    eudr: {
      applicable: true,
      commodity: "Holz & Holzwaren (HS 4419)",
      ddsReference: "",
      originCountry: "Österreich / Slowenien",
      lotNumber: "",
      status: "missing_dds",
    },
    dpp: {
      applicable: true,
      category: "furniture_homeware",
      materials: "100% Europäische Eiche (Quercus robur), Leinöl",
      repairability: "Abschleifbar & nachölbar (Lebensdauer >15 Jahre)",
    },
    passportSlug: "kp-holzwerk-eiche-brett",
  },
  {
    id: "prod_demo_merino_shirt",
    shopifyProductId: "gid://shopify/Product/901004",
    handle: "merino-funktionsshirt-alpin",
    title: "Merino Funktionsshirt Alpin 200g",
    vendor: "BergFaser Textil",
    productType: "Bekleidung / Textilien",
    sku: "BF-MER-200-M",
    gtin: "4260991234043",
    bodyHtml:
      "<p>Atmungsaktives Outdoor-Shirt aus <strong>100% Merinowolle (RWS-zertifiziert, Zertifikat #RWS-2026-AT-441)</strong>. <strong>Eco-friendly</strong> und perfekt für jede Bergtour.</p>",
    gpsr: {
      manufacturerName: "BergFaser Textil GmbH",
      manufacturerAddress: "Textilstraße 9, 5020 Salzburg, Österreich",
      manufacturerEmail: "compliance@bergfaser.example",
      euResponsiblePerson: "BergFaser Textil GmbH (EU-Hersteller)",
      safetyWarnings: "Schonwaschgang 30°C, nicht trocknergeeignet.",
      verified: true,
    },
    eudr: {
      applicable: false,
      status: "not_applicable",
    },
    dpp: {
      applicable: true,
      category: "textiles",
      materials: "100% Merinowolle (18,5 Mikron, RWS-zertifiziert)",
      originCountry: "Wolle: Neuseeland | Konfektion: Portugal",
      careInstructions: "30°C Wollwaschgang, liegend trocknen",
      certifications: "Responsible Wool Standard (RWS #RWS-2026-AT-441)",
    },
    passportSlug: "kp-bergfaser-merino-200",
  },
  {
    id: "prod_demo_ceramic_mug",
    shopifyProductId: "gid://shopify/Product/901005",
    handle: "steinzeug-kaffeebecher-matt",
    title: "Handgetöpferter Steinzeug-Becher 300ml",
    vendor: "Keramik Atelier Graz",
    productType: "Keramik & Geschirr",
    sku: "KA-MUG-300",
    gtin: "4260991234050",
    bodyHtml:
      "<p>Spülmaschinenfester Becher aus gebranntem Steinzeug (1.240°C), gefertigt in unserer Werkstatt in Graz. Lebensmittelechte bleifreie Glasur gemäß VO (EG) 1935/2004.</p>",
    gpsr: {
      manufacturerName: "Keramik Atelier Graz e.U.",
      manufacturerAddress: "Lendkai 31, 8020 Graz, Österreich",
      manufacturerEmail: "atelier@keramik-graz.example",
      euResponsiblePerson: "Keramik Atelier Graz e.U. (EU-Hersteller)",
      safetyWarnings: "Vor dem ersten Gebrauch spülen. Zerbrechlich.",
      verified: true,
    },
    eudr: {
      applicable: false,
      status: "not_applicable",
    },
    dpp: {
      applicable: false,
      category: "tableware",
      materials: "100% Steinzeug-Ton, bleifreie Glasur",
    },
    passportSlug: "kp-keramik-graz-becher",
  },
];

export async function ensureDemoShopSeeded(
  db: DbAdapter,
  rescanShopFn: (shopDomain: string) => Promise<void>
): Promise<void> {
  if (!config.enableDemoMode) return;
  const existing = await db.queryOne<{ shop_domain: string }>(
    `SELECT shop_domain FROM shops WHERE shop_domain = $1`,
    [DEMO_SHOP_DOMAIN]
  );
  if (existing) return;

  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO shops (shop_domain, shop_name, access_token_enc, refresh_token_enc, scopes, plan_tier, watcher_enabled, inbound_vault_email, locale, installed_at, updated_at)
     VALUES ($1, $2, '', '', $3, 'starter', 1, $4, 'de', $5, $5)`,
    [
      DEMO_SHOP_DOMAIN,
      "AlpenWerk Outdoor & Living (Demo-Shop)",
      config.shopifyScopes.join(","),
      `docs-alpenwerk@${config.inboundVaultDomain}`,
      now,
    ]
  );

  for (const p of DEMO_PRODUCTS) {
    await db.execute(
      `INSERT INTO products (
        id, shop_domain, shopify_product_id, handle, title, vendor, product_type,
        body_html, sku, gtin, compliance_score, gpsr_json, eudr_json, dpp_json,
        passport_slug, last_scanned_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,0,$11,$12,$13,$14,$15)`,
      [
        p.id,
        DEMO_SHOP_DOMAIN,
        p.shopifyProductId,
        p.handle,
        p.title,
        p.vendor,
        p.productType,
        p.bodyHtml,
        p.sku,
        p.gtin,
        JSON.stringify(p.gpsr),
        JSON.stringify(p.eudr),
        JSON.stringify(p.dpp),
        p.passportSlug,
        now,
      ]
    );
  }

  // Seed 2 supplier evidence documents (1 approved RWS cert, 1 pending EUDR supplier PDF)
  const approvedRaw =
    "Responsible Wool Standard Certificate #RWS-2026-AT-441. Holder: BergFaser Textil GmbH, Textilstraße 9, 5020 Salzburg, Austria. Valid until 2027-08-31. Covers 100% Merino Wool garments.";
  await db.execute(
    `INSERT INTO evidence_documents (
      id, shop_domain, supplier_name, filename, mime_type, file_path, sha256_hash,
      raw_text, extracted_json, status, expires_at, linked_product_ids, source, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [
      "ev_demo_rws",
      DEMO_SHOP_DOMAIN,
      "BergFaser Textil GmbH",
      "RWS_Zertifikat_2026_BergFaser.pdf",
      "application/pdf",
      "",
      sha256Hex(approvedRaw),
      approvedRaw,
      JSON.stringify({
        manufacturerName: "BergFaser Textil GmbH",
        manufacturerAddress: "Textilstraße 9, 5020 Salzburg, Österreich",
        manufacturerEmail: "compliance@bergfaser.example",
        certifications: ["Responsible Wool Standard (RWS #RWS-2026-AT-441)"],
        expiresAt: "2027-08-31",
        confidence: 0.96,
      }),
      "approved",
      "2027-08-31",
      JSON.stringify(["prod_demo_merino_shirt"]),
      "upload",
      now,
    ]
  );

  const pendingRaw =
    "EU Due Diligence Statement (EUDR) Confirmation. Operator: Holzwerk Salzkammergut GmbH, Seeuferstraße 4, 4810 Gmunden, Austria. Contact: office@holzwerk-skg.example. Commodity: Oak Timber HS 4419. Origin: Austria / Slovenia (Plot verified deforestation-free). DDS Reference: EU-DDS-2026-AT-994821-7. Lot: HW-2026-Q4-EICHE. Safety: Nur von Hand spülen, regelmäßig einölen.";
  await db.execute(
    `INSERT INTO evidence_documents (
      id, shop_domain, supplier_name, filename, mime_type, file_path, sha256_hash,
      raw_text, extracted_json, status, expires_at, linked_product_ids, source, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [
      "ev_demo_eudr_oak",
      DEMO_SHOP_DOMAIN,
      "Holzwerk Salzkammergut GmbH",
      "EUDR_DDS_Nachweis_Eiche_2026.pdf",
      "application/pdf",
      "",
      sha256Hex(pendingRaw),
      pendingRaw,
      JSON.stringify({
        manufacturerName: "Holzwerk Salzkammergut GmbH",
        manufacturerAddress: "Seeuferstraße 4, 4810 Gmunden, Österreich",
        manufacturerEmail: "office@holzwerk-skg.example",
        euResponsiblePerson: "Holzwerk Salzkammergut GmbH (EU-Hersteller)",
        safetyWarnings: "Nur von Hand spülen, regelmäßig mit lebensmittelechtem Öl pflegen.",
        eudrDdsReference: "EU-DDS-2026-AT-994821-7",
        eudrOriginCountry: "Österreich / Slowenien",
        eudrLotNumber: "HW-2026-Q4-EICHE",
        confidence: 0.94,
      }),
      "pending_review",
      "2028-12-31",
      JSON.stringify(["prod_demo_oak_board"]),
      "email_inbox",
      now,
    ]
  );

  // Seed 1 active Supplier Magic Link so user can test /supplier/demo-voltcraft-2027 immediately
  const linkExpires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  await db.execute(
    `INSERT INTO supplier_links (token, shop_domain, supplier_name, supplier_email, product_ids, required_docs, status, expires_at, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,'active',$7,$8)`,
    [
      "demo-voltcraft-2027",
      DEMO_SHOP_DOMAIN,
      "VoltCraft Mobility / EU-Importeur",
      "compliance@voltcraft.example",
      JSON.stringify(["prod_demo_ebike_battery"]),
      JSON.stringify(["GPSR EU-Verantwortlicher", "EU Batteriepass Annex XIII (Feb 2027)", "CE Konformitätserklärung"]),
      linkExpires,
      now,
    ]
  );

  await appendAuditLog(db, DEMO_SHOP_DOMAIN, "SHOP_INSTALLED", "system", {
    planTier: "starter",
    mode: "demo_sandbox",
  });

  await rescanShopFn(DEMO_SHOP_DOMAIN);
}
