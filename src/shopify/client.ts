import { config } from "../config.js";
import { DbAdapter, appendAuditLog } from "../db/database.js";
import { decryptSecret, encryptSecret } from "../db/crypto.js";
import { PLANS, PlanTier, normalizePlanTier } from "./plans.js";

export interface ShopTokenRow {
  shop_domain: string;
  access_token_enc: string;
  refresh_token_enc: string;
  token_expires_at: string | null;
}

export interface ShopifyGraphQLProduct {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  descriptionHtml: string;
  featuredImage?: { url: string } | null;
  variants: {
    nodes: Array<{ sku?: string | null; barcode?: string | null }>;
  };
}

/**
 * Exchanges an OAuth authorization code for an EXPIRING offline access token + refresh token
 * (mandatory for Shopify public apps from January 1, 2027).
 */
export async function exchangeExpiringOfflineToken(
  shop: string,
  code: string
): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  scope: string;
}> {
  const res = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: config.shopifyApiKey,
      client_secret: config.shopifyApiSecret,
      code,
      expiring: 1,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Shopify OAuth token exchange failed (${res.status}): ${body}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  };

  const expiresInSec = data.expires_in ?? 3600;
  const expiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || "",
    expiresAt,
    scope: data.scope || config.shopifyScopes.join(","),
  };
}

/**
 * Exchanges a Shopify App Bridge Session Token (id_token) for an expiring offline Admin API
 * access token under Shopify-Managed Installation (2026 Built for Shopify standard).
 */
export async function exchangeSessionTokenForOfflineToken(
  shop: string,
  sessionToken: string
): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  scope: string;
}> {
  const sendExchange = async (withExpiring: boolean) => {
    const payload: Record<string, unknown> = {
      client_id: config.shopifyApiKey,
      client_secret: config.shopifyApiSecret,
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      subject_token: sessionToken,
      subject_token_type: "urn:ietf:params:oauth:token-type:id_token",
      requested_token_type: "urn:shopify:params:oauth:token-type:offline-access-token",
    };
    if (withExpiring) payload.expiring = 1;
    return fetch(`https://${shop}/admin/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
  };

  let res = await sendExchange(true);
  if (!res.ok) {
    const firstErr = await res.text();
    if (/expiring/i.test(firstErr)) {
      res = await sendExchange(false);
    } else {
      throw new Error(`Shopify token exchange failed (${res.status}): ${firstErr}`);
    }
  }
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Shopify token exchange failed (${res.status}): ${body}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  };

  const expiresInSec = data.expires_in ?? 0;
  const expiresAt = expiresInSec > 0
    ? new Date(Date.now() + expiresInSec * 1000).toISOString()
    : "";

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || "",
    expiresAt,
    scope: data.scope || config.shopifyScopes.join(","),
  };
}

/**
 * Automatically refreshes an expiring Shopify offline token before it expires.
 */
export async function getValidShopifyAccessToken(
  db: DbAdapter,
  shopDomain: string
): Promise<string | null> {
  const row = await db.queryOne<ShopTokenRow>(
    `SELECT shop_domain, access_token_enc, refresh_token_enc, token_expires_at
     FROM shops WHERE shop_domain = $1`,
    [shopDomain]
  );
  if (!row || !row.access_token_enc) return null;

  const accessToken = decryptSecret(row.access_token_enc, config.encryptionKey);
  const refreshToken = decryptSecret(row.refresh_token_enc, config.encryptionKey);

  const expiresAtMs = row.token_expires_at ? Date.parse(row.token_expires_at) : 0;
  const needsRefresh = Boolean(refreshToken && expiresAtMs > 0 && expiresAtMs - Date.now() < 120_000);

  if (!needsRefresh) {
    return accessToken;
  }

  const res = await fetch(`https://${shopDomain}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: config.shopifyApiKey,
      client_secret: config.shopifyApiSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    // Fallback to existing token if refresh fails transiently
    return accessToken;
  }

  const refreshed = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  const newAccess = refreshed.access_token;
  const newRefresh = refreshed.refresh_token || refreshToken;
  const newExpiresAt = new Date(Date.now() + (refreshed.expires_in ?? 3600) * 1000).toISOString();

  await db.execute(
    `UPDATE shops
     SET access_token_enc = $1, refresh_token_enc = $2, token_expires_at = $3, updated_at = $4
     WHERE shop_domain = $5`,
    [
      encryptSecret(newAccess, config.encryptionKey),
      encryptSecret(newRefresh, config.encryptionKey),
      newExpiresAt,
      new Date().toISOString(),
      shopDomain,
    ]
  );

  return newAccess;
}

/**
 * Executes a GraphQL Admin API request (2026-10, 100% GraphQL-only per Shopify 2026 rules).
 */
export async function shopifyGraphQL<T = Record<string, unknown>>(
  db: DbAdapter,
  shopDomain: string,
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  const token = await getValidShopifyAccessToken(db, shopDomain);
  if (!token) {
    throw new Error(`No active Shopify access token for ${shopDomain}`);
  }

  const endpoint = `https://${shopDomain}/admin/api/${config.shopifyApiVersion}/graphql.json`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": token,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`Shopify GraphQL HTTP ${res.status}: ${await res.text()}`);
  }

  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (json.errors && json.errors.length > 0) {
    throw new Error(`Shopify GraphQL errors: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  return json.data as T;
}

export async function fetchShopProductsGraphQL(
  db: DbAdapter,
  shopDomain: string,
  first = 50
): Promise<ShopifyGraphQLProduct[]> {
  const query = `
    query KredoPassProducts($first: Int!) {
      products(first: $first) {
        nodes {
          id
          handle
          title
          vendor
          productType
          descriptionHtml
          featuredImage { url }
          variants(first: 1) {
            nodes { sku barcode }
          }
        }
      }
    }
  `;
  const data = await shopifyGraphQL<{ products: { nodes: ShopifyGraphQLProduct[] } }>(
    db,
    shopDomain,
    query,
    { first }
  );
  return data.products.nodes;
}

export async function updateProductDescriptionGraphQL(
  db: DbAdapter,
  shopDomain: string,
  shopifyProductId: string,
  descriptionHtml: string
): Promise<void> {
  const mutation = `
    mutation KredoPassUpdateProduct($product: ProductUpdateInput!) {
      productUpdate(product: $product) {
        product { id descriptionHtml }
        userErrors { field message }
      }
    }
  `;
  const data = await shopifyGraphQL<{
    productUpdate: { userErrors: Array<{ message: string }> };
  }>(db, shopDomain, mutation, {
    product: { id: shopifyProductId, descriptionHtml },
  });
  if (data.productUpdate.userErrors.length > 0) {
    throw new Error(data.productUpdate.userErrors.map((e) => e.message).join("; "));
  }
}

/**
 * Syncs verified GPSR / EmpCo / DPP data into native Shopify Metafields so the
 * Liquid Theme App Extension renders with 0 KB external JavaScript (Built for Shopify ready).
 */
export async function syncProductComplianceMetafieldGraphQL(
  db: DbAdapter,
  shopDomain: string,
  shopifyProductId: string,
  compliancePayload: Record<string, unknown>
): Promise<void> {
  const mutation = `
    mutation KredoPassSetMetafield($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        metafields { id namespace key }
        userErrors { field message }
      }
    }
  `;
  const data = await shopifyGraphQL<{
    metafieldsSet: { userErrors: Array<{ message: string }> };
  }>(db, shopDomain, mutation, {
    metafields: [
      {
        ownerId: shopifyProductId,
        namespace: "kredopass",
        key: "compliance_passport",
        type: "json",
        value: JSON.stringify(compliancePayload),
      },
    ],
  });
  if (data.metafieldsSet.userErrors.length > 0) {
    throw new Error(data.metafieldsSet.userErrors.map((e) => e.message).join("; "));
  }
}

/**
 * Returns Shopify's official hosted Managed App Pricing plan selection URL for a store.
 */
export function getManagedPricingUrl(shopDomain: string): string {
  const storeHandle = shopDomain.replace(/\.myshopify\.com$/i, "");
  return `https://admin.shopify.com/store/${encodeURIComponent(storeHandle)}/charges/${encodeURIComponent(config.shopifyAppHandle)}/pricing_plans`;
}

/**
 * Syncs the merchant's currently active Shopify Managed App Pricing subscription via GraphQL.
 */
export async function syncActiveShopifySubscription(
  db: DbAdapter,
  shopDomain: string
): Promise<{ planTier: PlanTier; subscriptionId: string | null } | null> {
  const token = await getValidShopifyAccessToken(db, shopDomain);
  if (!token) return null;

  const query = `
    query KredoPassActiveSubscriptions {
      currentAppInstallation {
        activeSubscriptions {
          id
          name
          status
          test
        }
      }
    }
  `;

  const data = await shopifyGraphQL<{
    currentAppInstallation?: {
      activeSubscriptions?: Array<{
        id: string;
        name: string;
        status: string;
        test?: boolean;
      }>;
    };
  }>(db, shopDomain, query);

  const subs = data.currentAppInstallation?.activeSubscriptions || [];
  const active =
    subs.find((s) => String(s.status || "").toUpperCase() === "ACTIVE") ||
    subs.find((s) => String(s.status || "").toUpperCase() === "ACCEPTED") ||
    subs[0];

  const resolvedTier: PlanTier = active ? normalizePlanTier(active.name) : "free";
  const resolvedSubId = active?.id || null;

  const existing = await db.queryOne<{ plan_tier: string; subscription_id: string | null }>(
    `SELECT plan_tier, subscription_id FROM shops WHERE shop_domain = $1`,
    [shopDomain]
  );

  if (
    existing &&
    (normalizePlanTier(existing.plan_tier) !== resolvedTier ||
      (existing.subscription_id || null) !== resolvedSubId)
  ) {
    await db.execute(
      `UPDATE shops SET plan_tier = $1, subscription_id = $2, updated_at = $3 WHERE shop_domain = $4`,
      [resolvedTier, resolvedSubId, new Date().toISOString(), shopDomain]
    );
    await appendAuditLog(db, shopDomain, "MANAGED_PRICING_SYNCED", "shopify_billing", {
      planTier: resolvedTier,
      subscriptionId: resolvedSubId,
      subscriptionName: active?.name || "Free",
      test: Boolean(active?.test),
    });
  }

  return { planTier: resolvedTier, subscriptionId: resolvedSubId };
}

/**
 * Directs live Shopify stores to Shopify Managed App Pricing (hosted plan selection page),
 * and handles instant local plan switching in Demo/Sandbox mode.
 */
export async function createShopifySubscription(
  db: DbAdapter,
  shopDomain: string,
  rawPlanTier: PlanTier | string,
  interval: "EVERY_30_DAYS" | "ANNUAL" = "EVERY_30_DAYS"
): Promise<{ confirmationUrl: string; subscriptionId: string; managedPricing?: boolean }> {
  const planTier = normalizePlanTier(rawPlanTier);
  const plan = PLANS[planTier] || PLANS.free;

  const token = await getValidShopifyAccessToken(db, shopDomain);
  if (!token) {
    // Demo / Sandbox fallback without live Shopify OAuth token
    if (plan.priceUsdMonthly <= 0) {
      await db.execute(
        `UPDATE shops SET plan_tier = 'free', subscription_id = NULL, updated_at = $1 WHERE shop_domain = $2`,
        [new Date().toISOString(), shopDomain]
      );
      await appendAuditLog(db, shopDomain, "PLAN_UPDATED_DEMO", "merchant", { planTier: "free", interval });
      return {
        confirmationUrl: `${config.appUrl}/app?demo=1&plan=free`,
        subscriptionId: "free",
      };
    }

    const demoSubId = `demo_sub_${planTier}_${Date.now()}`;
    await db.execute(
      `UPDATE shops SET plan_tier = $1, subscription_id = $2, updated_at = $3 WHERE shop_domain = $4`,
      [planTier, demoSubId, new Date().toISOString(), shopDomain]
    );
    await appendAuditLog(db, shopDomain, "PLAN_UPDATED_DEMO", "merchant", { planTier, interval });
    return {
      confirmationUrl: `${config.appUrl}/app?demo=1&plan=${planTier}`,
      subscriptionId: demoSubId,
    };
  }

  // Live Shopify store: use official Shopify Managed App Pricing hosted plan selection page
  return {
    confirmationUrl: getManagedPricingUrl(shopDomain),
    subscriptionId: "managed_pricing",
    managedPricing: true,
  };
}
