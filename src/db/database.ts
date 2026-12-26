import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";
import { config } from "../config.js";
import { computeAuditHash } from "./crypto.js";

const { Pool } = pg;

export interface DbAdapter {
  readonly dialect: "postgres" | "sqlite";
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  execute(sql: string, params?: unknown[]): Promise<void>;
  close(): Promise<void>;
}

/**
 * Converts PostgreSQL-style $1, $2 positional placeholders to SQLite ? placeholders
 * and expands repeated $N references in parameter order.
 */
function convertPgToSqlite(sql: string, params: unknown[]): { sql: string; params: unknown[] } {
  const mappedParams: unknown[] = [];
  const converted = sql.replace(/\$(\d+)/g, (_match, idxStr) => {
    const idx = Number.parseInt(idxStr, 10) - 1;
    const value = params[idx];
    if (typeof value === "boolean") {
      mappedParams.push(value ? 1 : 0);
    } else if (value === undefined) {
      mappedParams.push(null);
    } else {
      mappedParams.push(value);
    }
    return "?";
  });
  return { sql: converted, params: mappedParams };
}

class SqliteAdapter implements DbAdapter {
  readonly dialect = "sqlite" as const;
  private db: DatabaseSync;

  constructor(sqlitePath: string) {
    if (sqlitePath !== ":memory:") {
      fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
    }
    this.db = new DatabaseSync(sqlitePath);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA foreign_keys = ON;");
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const c = convertPgToSqlite(sql, params);
    const stmt = this.db.prepare(c.sql);
    return stmt.all(...(c.params as Array<string | number | null | Uint8Array>)) as T[];
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params: unknown[] = []): Promise<void> {
    const c = convertPgToSqlite(sql, params);
    if (c.params.length === 0) {
      this.db.exec(c.sql);
      return;
    }
    const stmt = this.db.prepare(c.sql);
    stmt.run(...(c.params as Array<string | number | null | Uint8Array>));
  }

  async close(): Promise<void> {
    this.db.close();
  }
}

class PostgresAdapter implements DbAdapter {
  readonly dialect = "postgres" as const;
  private pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString, max: 10 });
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.pool.query(sql, params);
    return res.rows as T[];
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params: unknown[] = []): Promise<void> {
    await this.pool.query(sql, params);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS shops (
    shop_domain TEXT PRIMARY KEY,
    shop_name TEXT NOT NULL DEFAULT '',
    access_token_enc TEXT NOT NULL DEFAULT '',
    refresh_token_enc TEXT NOT NULL DEFAULT '',
    token_expires_at TEXT,
    scopes TEXT NOT NULL DEFAULT '',
    plan_tier TEXT NOT NULL DEFAULT 'free',
    subscription_id TEXT,
    watcher_enabled INTEGER NOT NULL DEFAULT 1,
    inbound_vault_email TEXT NOT NULL DEFAULT '',
    locale TEXT NOT NULL DEFAULT 'de',
    installed_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    shop_domain TEXT NOT NULL,
    shopify_product_id TEXT NOT NULL,
    handle TEXT NOT NULL,
    title TEXT NOT NULL,
    vendor TEXT NOT NULL DEFAULT '',
    product_type TEXT NOT NULL DEFAULT '',
    body_html TEXT NOT NULL DEFAULT '',
    sku TEXT NOT NULL DEFAULT '',
    gtin TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    compliance_score INTEGER NOT NULL DEFAULT 0,
    gpsr_status TEXT NOT NULL DEFAULT 'missing',
    empco_status TEXT NOT NULL DEFAULT 'clean',
    eudr_status TEXT NOT NULL DEFAULT 'not_applicable',
    dpp_status TEXT NOT NULL DEFAULT 'not_applicable',
    gpsr_json TEXT NOT NULL DEFAULT '{}',
    eudr_json TEXT NOT NULL DEFAULT '{}',
    dpp_json TEXT NOT NULL DEFAULT '{}',
    passport_slug TEXT UNIQUE,
    metaobject_id TEXT,
    last_scanned_at TEXT NOT NULL
  );`,

  `CREATE INDEX IF NOT EXISTS idx_products_shop ON products (shop_domain);`,

  `CREATE TABLE IF NOT EXISTS findings (
    id TEXT PRIMARY KEY,
    shop_domain TEXT NOT NULL,
    product_id TEXT NOT NULL,
    rule_family TEXT NOT NULL,
    severity TEXT NOT NULL,
    article_ref TEXT NOT NULL,
    matched_text TEXT NOT NULL,
    explanation_de TEXT NOT NULL,
    explanation_en TEXT NOT NULL,
    suggested_rewrite TEXT NOT NULL DEFAULT '',
    previous_html TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    evidence_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,

  `CREATE INDEX IF NOT EXISTS idx_findings_shop ON findings (shop_domain, status);`,

  `CREATE TABLE IF NOT EXISTS evidence_documents (
    id TEXT PRIMARY KEY,
    shop_domain TEXT NOT NULL,
    supplier_name TEXT NOT NULL DEFAULT '',
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL DEFAULT 'application/pdf',
    file_path TEXT NOT NULL DEFAULT '',
    sha256_hash TEXT NOT NULL,
    raw_text TEXT NOT NULL DEFAULT '',
    extracted_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending_review',
    expires_at TEXT,
    linked_product_ids TEXT NOT NULL DEFAULT '[]',
    source TEXT NOT NULL DEFAULT 'upload',
    created_at TEXT NOT NULL
  );`,

  `CREATE INDEX IF NOT EXISTS idx_evidence_shop ON evidence_documents (shop_domain);`,

  `CREATE TABLE IF NOT EXISTS supplier_links (
    token TEXT PRIMARY KEY,
    shop_domain TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    supplier_email TEXT NOT NULL DEFAULT '',
    product_ids TEXT NOT NULL DEFAULT '[]',
    required_docs TEXT NOT NULL DEFAULT '["GPSR","EmpCo","EUDR"]',
    status TEXT NOT NULL DEFAULT 'active',
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    shop_domain TEXT NOT NULL,
    action TEXT NOT NULL,
    actor TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    prev_hash TEXT NOT NULL,
    entry_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,

  `CREATE INDEX IF NOT EXISTS idx_audit_shop ON audit_logs (shop_domain, created_at);`,

  `CREATE TABLE IF NOT EXISTS public_scans (
    id TEXT PRIMARY KEY,
    target_url TEXT NOT NULL,
    score INTEGER NOT NULL,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,
];

export async function createDatabase(overrideSqlitePath?: string): Promise<DbAdapter> {
  const db: DbAdapter =
    !overrideSqlitePath && config.databaseUrl
      ? new PostgresAdapter(config.databaseUrl)
      : new SqliteAdapter(overrideSqlitePath || config.sqlitePath);

  for (const stmt of SCHEMA_STATEMENTS) {
    await db.execute(stmt);
  }
  return db;
}

export async function appendAuditLog(
  db: DbAdapter,
  shopDomain: string,
  action: string,
  actor: string,
  payload: Record<string, unknown>
): Promise<{ id: string; entryHash: string }> {
  const id = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = new Date().toISOString();
  const payloadJson = JSON.stringify(payload);
  const latest = await db.queryOne<{ entry_hash: string }>(
    `SELECT entry_hash FROM audit_logs WHERE shop_domain = $1 ORDER BY created_at DESC, id DESC LIMIT 1`,
    [shopDomain]
  );
  const prevHash = latest?.entry_hash || "GENESIS_00000000000000000000000000000000";
  const entryHash = computeAuditHash(prevHash, shopDomain, action, actor, payloadJson, createdAt);

  await db.execute(
    `INSERT INTO audit_logs (id, shop_domain, action, actor, payload_json, prev_hash, entry_hash, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, shopDomain, action, actor, payloadJson, prevHash, entryHash, createdAt]
  );

  return { id, entryHash };
}
