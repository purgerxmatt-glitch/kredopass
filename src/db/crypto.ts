import crypto from "node:crypto";

export function encryptSecret(plaintext: string, key: Buffer): string {
  if (!plaintext) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(encoded: string, key: Buffer): string {
  if (!encoded) return "";
  const parts = encoded.split(":");
  if (parts.length !== 3) return "";
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function sha256Hex(input: string | Buffer): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function computeAuditHash(
  prevHash: string,
  shopDomain: string,
  action: string,
  actor: string,
  payloadJson: string,
  createdAt: string
): string {
  return sha256Hex(`${prevHash}|${shopDomain}|${action}|${actor}|${payloadJson}|${createdAt}`);
}

export function verifyHmacSha256Base64(rawBody: Buffer, secret: string, receivedHeader: string): boolean {
  if (!secret || !receivedHeader) return false;
  const digest = crypto.createHmac("sha256", secret).update(rawBody).digest("base64");
  const a = Buffer.from(digest, "utf8");
  const b = Buffer.from(receivedHeader.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyShopifyQueryHmac(query: Record<string, string>, secret: string): boolean {
  const receivedHmac = query.hmac;
  if (!receivedHmac || !secret) return false;
  const message = Object.keys(query)
    .filter((k) => k !== "hmac" && k !== "signature")
    .sort()
    .map((k) => `${k}=${query[k]}`)
    .join("&");
  const computed = crypto.createHmac("sha256", secret).update(message).digest("hex");
  const a = Buffer.from(computed, "utf8");
  const b = Buffer.from(receivedHmac, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyShopifySessionTokenJwt(
  token: string,
  apiSecret: string,
  expectedApiKey?: string
): { shop: string; sub: string; exp: number } | null {
  if (!token || !apiSecret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac("sha256", apiSecret)
    .update(`${headerB64}.${payloadB64}`)
    .digest("base64url");
  const a = Buffer.from(expectedSig, "utf8");
  const b = Buffer.from(sigB64, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      dest?: string;
      aud?: string;
      sub?: string;
      exp?: number;
      nbf?: number;
    };
    const now = Math.floor(Date.now() / 1000);
    if (!payload.dest || !payload.exp || payload.exp < now - 30) return null;
    if (payload.nbf && payload.nbf > now + 30) return null;
    if (expectedApiKey && payload.aud && payload.aud !== expectedApiKey) return null;
    const shop = payload.dest.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    return { shop, sub: payload.sub || "merchant", exp: payload.exp };
  } catch {
    return null;
  }
}

export function randomToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("base64url");
}
