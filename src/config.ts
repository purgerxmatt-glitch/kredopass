import path from "node:path";
import crypto from "node:crypto";

export type AiProvider = "mistral" | "openai" | "anthropic" | "local";

export interface AppConfig {
  nodeEnv: string;
  port: number;
  appUrl: string;
  publicPassportBaseUrl: string;
  supportEmail: string;
  databaseUrl: string | null;
  sqlitePath: string;
  uploadDir: string;
  encryptionKey: Buffer;
  shopifyApiKey: string;
  shopifyApiSecret: string;
  shopifyApiVersion: string;
  shopifyAppHandle: string;
  shopifyScopes: string[];
  aiProvider: AiProvider;
  aiApiKey: string;
  aiModel: string;
  aiBaseUrl: string;
  inboundVaultDomain: string;
  inboundWebhookSecret: string;
  shopifyAppStoreUrl: string;
  enableDemoMode: boolean;
}

function deriveKey(raw: string | undefined): Buffer {
  if (raw && /^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  const seed = raw || "kredopass-local-dev-key-change-in-production";
  return crypto.createHash("sha256").update(seed).digest();
}

export function loadConfig(): AppConfig {
  const port = Number.parseInt(process.env.PORT || "3000", 10);
  const appUrl = (process.env.APP_URL || `http://localhost:${port}`).replace(/\/+$/, "");
  const rawDbUrl = (process.env.DATABASE_URL || "").trim();
  const isPg = rawDbUrl.startsWith("postgres://") || rawDbUrl.startsWith("postgresql://");

  const providerRaw = (process.env.AI_PROVIDER || "local").toLowerCase();
  const aiProvider: AiProvider =
    providerRaw === "mistral" || providerRaw === "openai" || providerRaw === "anthropic"
      ? providerRaw
      : "local";

  return {
    nodeEnv: process.env.NODE_ENV || "development",
    port,
    appUrl,
    publicPassportBaseUrl: (process.env.PUBLIC_PASSPORT_BASE_URL || `${appUrl}/p`).replace(/\/+$/, ""),
    supportEmail: process.env.SUPPORT_EMAIL || "support@kredopass.com",
    databaseUrl: isPg ? rawDbUrl : null,
    sqlitePath: process.env.SQLITE_PATH || path.resolve(process.cwd(), "data/kredopass.sqlite"),
    uploadDir: process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads"),
    encryptionKey: deriveKey(process.env.APP_ENCRYPTION_KEY),
    shopifyApiKey: process.env.SHOPIFY_API_KEY || "",
    shopifyApiSecret: process.env.SHOPIFY_API_SECRET || "",
    shopifyApiVersion: process.env.SHOPIFY_API_VERSION || "2026-10",
    shopifyAppHandle: process.env.SHOPIFY_APP_HANDLE || "kredopass-eu-compliance-dpp",
    shopifyScopes: (
      process.env.SHOPIFY_SCOPES ||
      "read_products,write_products,read_content,write_content,read_metaobjects,write_metaobjects"
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    aiProvider,
    aiApiKey: process.env.AI_API_KEY || "",
    aiModel: process.env.AI_MODEL || (aiProvider === "mistral" ? "mistral-small-latest" : "gpt-4o-mini"),
    aiBaseUrl:
      process.env.AI_BASE_URL ||
      (aiProvider === "mistral"
        ? "https://api.mistral.ai/v1"
        : aiProvider === "anthropic"
          ? "https://api.anthropic.com/v1"
          : "https://api.openai.com/v1"),
    inboundVaultDomain: process.env.INBOUND_VAULT_DOMAIN || "docs.kredopass.com",
    inboundWebhookSecret: process.env.INBOUND_WEBHOOK_SECRET || "dev-inbound-secret",
    shopifyAppStoreUrl:
      process.env.SHOPIFY_APP_STORE_URL || "https://apps.shopify.com/kredopass-eu-compliance-dpp#modal-show=ReviewListingModal",
    enableDemoMode: (process.env.ENABLE_DEMO_MODE ?? "true").toLowerCase() !== "false",
  };
}

export const config = loadConfig();
