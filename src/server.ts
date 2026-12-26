import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { Request, Response } from "express";
import { config } from "./config.js";
import { createDatabase, DbAdapter } from "./db/database.js";
import { ensureDemoShopSeeded } from "./db/seedDemo.js";
import { rescanEntireShop, scanPersistedProduct } from "./engine/complianceScanner.js";
import { createShopifyRouter } from "./shopify/routes.js";
import { createApiRouter } from "./routes/api.js";
import { createPublicPagesRouter } from "./routes/publicPages.js";
import { createLegalAndDocsRouter } from "./routes/legalPages.js";
import { createSeoRouter } from "./routes/seoPages.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../public");

export async function createApp(overrideSqlitePath?: string): Promise<{
  app: express.Express;
  db: DbAdapter;
}> {
  const db = await createDatabase(overrideSqlitePath);
  await ensureDemoShopSeeded(db, (shop) => rescanEntireShop(db, shop));

  const app = express();
  app.disable("x-powered-by");

  // Capture raw request body reliably for ALL Shopify webhooks (even empty/non-JSON test payloads)
  app.use(
    "/api/webhooks",
    express.raw({ type: "*/*", limit: "10mb" }),
    (req: Request, _res: Response, next) => {
      const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("", "utf8");
      (req as Request & { rawBody?: Buffer }).rawBody = raw;
      try {
        req.body = raw.length > 0 ? JSON.parse(raw.toString("utf8")) : {};
      } catch {
        req.body = {};
      }
      next();
    }
  );

  // Capture raw request body for any other JSON routes
  app.use(
    express.json({
      limit: "10mb",
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));

  // Frame-ancestors CSP header required for Shopify Embedded Admin Apps
  app.use((req: Request, res: Response, next) => {
    const shop = String(req.query.shop || "");
    if (req.path.startsWith("/app") && /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shop)) {
      res.setHeader(
        "Content-Security-Policy",
        `frame-ancestors https://${shop} https://admin.shopify.com;`
      );
    }
    next();
  });

  // Static assets (Vanilla CSS & JS — zero external CDNs, zero Google Fonts)
  app.get("/favicon.ico", (_req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, "assets", "favicon.svg"));
  });
  app.use("/assets", express.static(path.join(publicDir, "assets"), { maxAge: "5m" }));

  // API & Shopify OAuth / Webhooks / Billing routes
  app.use(
    "/api",
    createShopifyRouter({
      db,
      scanProductById: (shop, productId) => scanPersistedProduct(db, shop, productId),
      rescanShop: (shop) => rescanEntireShop(db, shop),
    })
  );
  app.use("/api", createApiRouter(db));

  // Public Multilingual QR Product Passport pages (/p/:slug), Legal/Docs, and Programmatic SEO Hub
  app.use(createPublicPagesRouter(db));
  app.use(createLegalAndDocsRouter());
  app.use(createSeoRouter(db));

  // HTML Surfaces
  app.get("/", (_req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });

  const appHtmlTemplate = fs.readFileSync(path.join(publicDir, "app.html"), "utf8");
  app.get("/app", (req: Request, res: Response) => {
    const isShopifyContext = Boolean(req.query.shop || req.query.host || req.query.embedded || req.query.id_token);
    if (config.shopifyApiKey && isShopifyContext) {
      const safeKey = config.shopifyApiKey.replace(/[^a-zA-Z0-9_-]/g, "");
      const bridgeHead =
        `<head>\n` +
        `  <meta name="shopify-api-key" content="${safeKey}" />\n` +
        `  <script src="https://cdn.shopify.com/shopifycloud/app-bridge.js"></script>`;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(appHtmlTemplate.replace("<head>", bridgeHead));
      return;
    }
    res.sendFile(path.join(publicDir, "app.html"));
  });

  app.get("/supplier/:token", (_req: Request, res: Response) => {
    res.sendFile(path.join(publicDir, "supplier.html"));
  });

  return { app, db };
}

// Start HTTP server when executed directly
const isDirectEntry =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  createApp()
    .then(({ app }) => {
      app.listen(config.port, "0.0.0.0", () => {
        console.log(
          `[KredoPass] Running at ${config.appUrl} (port ${config.port}, AI=${config.aiProvider}, demo=${config.enableDemoMode})`
        );
      });
    })
    .catch((err) => {
      console.error("[KredoPass] Fatal startup error:", err);
      process.exit(1);
    });
}
