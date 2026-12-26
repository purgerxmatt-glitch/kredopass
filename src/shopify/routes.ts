import { Router, Request, Response } from "express";
import { config } from "../config.js";
import { DbAdapter, appendAuditLog } from "../db/database.js";
import {
  encryptSecret,
  randomToken,
  verifyHmacSha256Base64,
  verifyShopifyQueryHmac,
  verifyShopifySessionTokenJwt,
} from "../db/crypto.js";
import {
  createShopifySubscription,
  exchangeExpiringOfflineToken,
  exchangeSessionTokenForOfflineToken,
  fetchShopProductsGraphQL,
} from "./client.js";
import { PlanTier, normalizePlanTier } from "./plans.js";

const oauthStateCache = new Map<string, { shop: string; createdAt: number }>();

function isValidShopifyDomain(shop: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/.test(shop);
}

export interface ShopifyRoutesDeps {
  db: DbAdapter;
  scanProductById: (shopDomain: string, productId: string) => Promise<void>;
  rescanShop: (shopDomain: string) => Promise<void>;
}

async function syncShopProductsInitial(
  deps: ShopifyRoutesDeps,
  shop: string
): Promise<number> {
  const now = new Date().toISOString();
  const shopShort = shop.replace(/\.myshopify\.com$/, "");
  const products = await fetchShopProductsGraphQL(deps.db, shop, 50);
  for (const p of products) {
    const numericId = p.id.split("/").pop() || randomToken(8);
    const id = `prod_${shopShort}_${numericId}`;
    const slug = `kp-${shopShort.slice(0, 12)}-${p.handle.slice(0, 28)}-${numericId.slice(-4)}`;
    const sku = p.variants.nodes[0]?.sku || "";
    const gtin = p.variants.nodes[0]?.barcode || "";
    await deps.db.execute(
      `INSERT INTO products (
        id, shop_domain, shopify_product_id, handle, title, vendor, product_type,
        body_html, sku, gtin, image_url, passport_slug, last_scanned_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        vendor = EXCLUDED.vendor,
        product_type = EXCLUDED.product_type,
        body_html = EXCLUDED.body_html,
        sku = EXCLUDED.sku,
        gtin = EXCLUDED.gtin`,
      [
        id,
        shop,
        p.id,
        p.handle,
        p.title,
        p.vendor || "",
        p.productType || "",
        p.descriptionHtml || "",
        sku,
        gtin,
        p.featuredImage?.url || "",
        slug,
        now,
      ]
    );
  }
  await deps.rescanShop(shop);
  return products.length;
}

export function createShopifyRouter(deps: ShopifyRoutesDeps): Router {
  const router = Router();

  // 0. Shopify-Managed Installation Token Exchange (2026 Built for Shopify standard)
  router.post("/auth/session-exchange", async (req: Request, res: Response) => {
    try {
      if (!config.shopifyApiKey || !config.shopifyApiSecret) {
        res.json({ ok: true, mode: "demo" });
        return;
      }

      const authHeader = String(req.headers.authorization || "");
      const bodyToken = String((req.body as { idToken?: string })?.idToken || "").trim();
      const idToken = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : bodyToken;

      if (!idToken) {
        res.status(401).json({ error: "Missing Shopify session token." });
        return;
      }

      const verified = verifyShopifySessionTokenJwt(
        idToken,
        config.shopifyApiSecret,
        config.shopifyApiKey
      );
      if (!verified?.shop || !isValidShopifyDomain(verified.shop.toLowerCase())) {
        console.warn("[KredoPass] Invalid Shopify session token received on /api/auth/session-exchange");
        res.status(401).json({ error: "Invalid Shopify session token." });
        return;
      }

      const shop = verified.shop.toLowerCase();
      const existing = await deps.db.queryOne<{ shop_domain: string; access_token_enc: string }>(
        `SELECT shop_domain, access_token_enc FROM shops WHERE shop_domain = $1`,
        [shop]
      );

      if (!existing || !existing.access_token_enc) {
        const tokenResult = await exchangeSessionTokenForOfflineToken(shop, idToken);
        const now = new Date().toISOString();
        const shopShort = shop.replace(/\.myshopify\.com$/, "");
        const vaultEmail = `docs-${shopShort}@${config.inboundVaultDomain}`;

        await deps.db.execute(
          `INSERT INTO shops (
            shop_domain, shop_name, access_token_enc, refresh_token_enc, token_expires_at,
            scopes, plan_tier, watcher_enabled, inbound_vault_email, locale, installed_at, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,'free',1,$7,'de',$8,$8)
          ON CONFLICT (shop_domain) DO UPDATE SET
            access_token_enc = EXCLUDED.access_token_enc,
            refresh_token_enc = EXCLUDED.refresh_token_enc,
            token_expires_at = EXCLUDED.token_expires_at,
            scopes = EXCLUDED.scopes,
            updated_at = EXCLUDED.updated_at`,
          [
            shop,
            shopShort,
            encryptSecret(tokenResult.accessToken, config.encryptionKey),
            encryptSecret(tokenResult.refreshToken, config.encryptionKey),
            tokenResult.expiresAt,
            tokenResult.scope,
            vaultEmail,
            now,
          ]
        );

        await appendAuditLog(deps.db, shop, "SHOP_MANAGED_INSTALLED", "shopify_token_exchange", {
          tokenType: tokenResult.expiresAt ? "expiring_offline" : "offline",
          expiresAt: tokenResult.expiresAt || null,
        });

        let syncedCount = 0;
        try {
          syncedCount = await syncShopProductsInitial(deps, shop);
        } catch (syncErr) {
          console.error(`[KredoPass] Initial token-exchange sync failed for ${shop}:`, syncErr);
        }

        console.log(`[KredoPass] Managed install bootstrapped for ${shop} (products=${syncedCount})`);
        res.json({ ok: true, shop, newlyInstalled: true, syncedProducts: syncedCount });
        return;
      }

      res.json({ ok: true, shop, newlyInstalled: false });
    } catch (err) {
      console.error("[KredoPass] Session token exchange error:", err);
      res.status(500).json({ error: "Shopify session authentication failed." });
    }
  });

  // 1. OAuth Install Start (fallback for standalone/direct installs)
  router.get("/auth/install", (req: Request, res: Response) => {
    const shop = String(req.query.shop || "").trim().toLowerCase();
    if (!isValidShopifyDomain(shop)) {
      res.status(400).json({ error: "Invalid Shopify shop domain (expected *.myshopify.com)" });
      return;
    }
    if (!config.shopifyApiKey || !config.shopifyApiSecret) {
      res.redirect(`/app?demo=1&notice=configure_shopify_keys`);
      return;
    }

    const state = randomToken(16);
    oauthStateCache.set(state, { shop, createdAt: Date.now() });

    const redirectUri = `${config.appUrl}/api/auth/callback`;
    const installUrl =
      `https://${shop}/admin/oauth/authorize` +
      `?client_id=${encodeURIComponent(config.shopifyApiKey)}` +
      `&scope=${encodeURIComponent(config.shopifyScopes.join(","))}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&state=${encodeURIComponent(state)}`;

    res.redirect(installUrl);
  });

  // 2. OAuth Callback (verifies HMAC + state, stores AES-256-GCM encrypted expiring offline token)
  router.get("/auth/callback", async (req: Request, res: Response) => {
    try {
      const queryRecord: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.query)) {
        if (typeof v === "string") queryRecord[k] = v;
      }

      const shop = (queryRecord.shop || "").toLowerCase();
      const code = queryRecord.code || "";
      const state = queryRecord.state || "";

      const cached = oauthStateCache.get(state);
      oauthStateCache.delete(state);

      if (!isValidShopifyDomain(shop) || !code || !cached || cached.shop !== shop) {
        res.status(400).send("Invalid OAuth state or shop parameter.");
        return;
      }
      if (!verifyShopifyQueryHmac(queryRecord, config.shopifyApiSecret)) {
        res.status(401).send("Invalid Shopify HMAC signature.");
        return;
      }

      const tokenResult = await exchangeExpiringOfflineToken(shop, code);
      const now = new Date().toISOString();
      const shopShort = shop.replace(/\.myshopify\.com$/, "");
      const vaultEmail = `docs-${shopShort}@${config.inboundVaultDomain}`;

      await deps.db.execute(
        `INSERT INTO shops (
          shop_domain, shop_name, access_token_enc, refresh_token_enc, token_expires_at,
          scopes, plan_tier, watcher_enabled, inbound_vault_email, locale, installed_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,'free',1,$7,'de',$8,$8)
        ON CONFLICT (shop_domain) DO UPDATE SET
          access_token_enc = EXCLUDED.access_token_enc,
          refresh_token_enc = EXCLUDED.refresh_token_enc,
          token_expires_at = EXCLUDED.token_expires_at,
          scopes = EXCLUDED.scopes,
          updated_at = EXCLUDED.updated_at`,
        [
          shop,
          shopShort,
          encryptSecret(tokenResult.accessToken, config.encryptionKey),
          encryptSecret(tokenResult.refreshToken, config.encryptionKey),
          tokenResult.expiresAt,
          tokenResult.scope,
          vaultEmail,
          now,
        ]
      );

      await appendAuditLog(deps.db, shop, "SHOP_OAUTH_INSTALLED", "shopify_oauth", {
        tokenType: "expiring_offline",
        expiresAt: tokenResult.expiresAt,
      });

      // Kick off initial background product import + compliance scan
      void syncShopProductsInitial(deps, shop).catch((err) => {
        console.error(`[KredoPass] Initial sync failed for ${shop}:`, err);
      });

      const host = queryRecord.host || "";
      res.redirect(`/app?shop=${encodeURIComponent(shop)}&host=${encodeURIComponent(host)}`);
    } catch (err) {
      console.error("[KredoPass] OAuth callback error:", err);
      res.status(500).send("OAuth authentication error.");
    }
  });

  // 3. Billing confirmation return URL
  router.get("/billing/confirm", async (req: Request, res: Response) => {
    const shop = String(req.query.shop || "");
    const tier = normalizePlanTier(String(req.query.tier || "starter"));
    const chargeId = String(req.query.charge_id || "");
    if (shop) {
      await deps.db.execute(
        `UPDATE shops SET plan_tier = $1, subscription_id = $2, updated_at = $3 WHERE shop_domain = $4`,
        [tier, chargeId || null, new Date().toISOString(), shop]
      );
      await appendAuditLog(deps.db, shop, "BILLING_SUBSCRIPTION_CONFIRMED", "shopify_billing", {
        planTier: tier,
        chargeId,
      });
    }
    if (shop && config.shopifyApiKey && isValidShopifyDomain(shop)) {
      res.redirect(`https://${shop}/admin/apps/${encodeURIComponent(config.shopifyApiKey)}`);
      return;
    }
    res.redirect(`/app?shop=${encodeURIComponent(shop)}&upgraded=${encodeURIComponent(tier)}`);
  });

  // Helper to verify Shopify Webhook HMAC using rawBody Buffer captured by Express middleware
  function verifyWebhook(req: Request, res: Response): { shop: string; topic: string } | null {
    const hmac = String(req.headers["x-shopify-hmac-sha256"] || "");
    const shop = String(req.headers["x-shopify-shop-domain"] || "").toLowerCase();
    const topic = String(req.headers["x-shopify-topic"] || "");
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? Buffer.alloc(0);

    if (config.shopifyApiSecret) {
      const valid = Boolean(hmac) && verifyHmacSha256Base64(rawBody, config.shopifyApiSecret, hmac);
      console.log(`[KredoPass] Webhook ${req.path} topic=${topic || "-"} shop=${shop || "-"} hmacValid=${valid}`);
      if (!valid) {
        res.status(401).json({ error: "Invalid webhook HMAC signature" });
        return null;
      }
    }
    return { shop, topic };
  }

  // 4. Real-Time Product Watcher Webhook (products/create & products/update)
  router.post("/webhooks/products", async (req: Request, res: Response) => {
    const verified = verifyWebhook(req, res);
    if (!verified) return;

    const payload = req.body as {
      id?: number | string;
      handle?: string;
      title?: string;
      vendor?: string;
      product_type?: string;
      body_html?: string;
      variants?: Array<{ sku?: string; barcode?: string }>;
    };

    if (verified.shop && payload?.id) {
      const shopShort = verified.shop.replace(/\.myshopify\.com$/, "");
      const pid = `prod_${shopShort}_${payload.id}`;
      const now = new Date().toISOString();
      const slug = `kp-${shopShort.slice(0, 12)}-${(payload.handle || "item").slice(0, 28)}-${String(payload.id).slice(-4)}`;

      await deps.db.execute(
        `INSERT INTO products (
          id, shop_domain, shopify_product_id, handle, title, vendor, product_type,
          body_html, sku, gtin, passport_slug, last_scanned_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          vendor = EXCLUDED.vendor,
          product_type = EXCLUDED.product_type,
          body_html = EXCLUDED.body_html,
          last_scanned_at = EXCLUDED.last_scanned_at`,
        [
          pid,
          verified.shop,
          `gid://shopify/Product/${payload.id}`,
          payload.handle || String(payload.id),
          payload.title || "Untitled Product",
          payload.vendor || "",
          payload.product_type || "",
          payload.body_html || "",
          payload.variants?.[0]?.sku || "",
          payload.variants?.[0]?.barcode || "",
          slug,
          now,
        ]
      );

      await deps.scanProductById(verified.shop, pid);
      await appendAuditLog(deps.db, verified.shop, "WATCHER_WEBHOOK_SCANNED", "kredopass_watcher", {
        topic: verified.topic,
        productId: pid,
      });
    }

    res.status(200).json({ ok: true });
  });

  // 5. App Uninstalled Webhook (clears tokens cleanly)
  router.post("/webhooks/app-uninstalled", async (req: Request, res: Response) => {
    const verified = verifyWebhook(req, res);
    if (!verified) return;

    if (verified.shop) {
      await deps.db.execute(
        `UPDATE shops SET access_token_enc = '', refresh_token_enc = '', plan_tier = 'free', updated_at = $1 WHERE shop_domain = $2`,
        [new Date().toISOString(), verified.shop]
      );
      await appendAuditLog(deps.db, verified.shop, "APP_UNINSTALLED", "shopify_webhook", {});
    }
    res.status(200).json({ ok: true });
  });

  // 6. Mandatory GDPR / Privacy Compliance Webhooks (customers/data_request, customers/redact, shop/redact)
  router.post("/webhooks/compliance", async (req: Request, res: Response) => {
    const verified = verifyWebhook(req, res);
    if (!verified) return;

    // KredoPass stores ZERO customer PII; on shop/redact we purge shop compliance records.
    if (verified.topic === "shop/redact" && verified.shop) {
      await deps.db.execute(`DELETE FROM findings WHERE shop_domain = $1`, [verified.shop]);
      await deps.db.execute(`DELETE FROM products WHERE shop_domain = $1`, [verified.shop]);
      await deps.db.execute(`DELETE FROM evidence_documents WHERE shop_domain = $1`, [verified.shop]);
      await deps.db.execute(`DELETE FROM supplier_links WHERE shop_domain = $1`, [verified.shop]);
      await deps.db.execute(`DELETE FROM audit_logs WHERE shop_domain = $1`, [verified.shop]);
      await deps.db.execute(`DELETE FROM shops WHERE shop_domain = $1`, [verified.shop]);
    }
    res.status(200).json({ ok: true, customerPiiStored: false });
  });

  // Helper endpoint to create subscription via Billing API
  router.post("/billing/subscribe", async (req: Request, res: Response) => {
    try {
      const { shop, tier, interval } = req.body as {
        shop?: string;
        tier?: PlanTier;
        interval?: "EVERY_30_DAYS" | "ANNUAL";
      };
      if (!shop || !tier) {
        res.status(400).json({ error: "Missing shop or tier" });
        return;
      }
      const result = await createShopifySubscription(
        deps.db,
        shop,
        tier,
        interval === "ANNUAL" ? "ANNUAL" : "EVERY_30_DAYS"
      );
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Billing error" });
    }
  });

  return router;
}
