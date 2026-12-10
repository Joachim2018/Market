import crypto from "crypto";

export const ADMIN_COOKIE = "tableit_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s) throw new Error("ADMIN_SESSION_SECRET is not set");
  return s;
}

/** Builds a signed "expiry.signature" token. No session table needed. */
export function createSessionToken(): string {
  const expires = Date.now() + SESSION_TTL_MS;
  const signature = crypto
    .createHmac("sha256", secret())
    .update(String(expires))
    .digest("hex");
  return `${expires}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const [expiresStr, signature] = token.split(".");
  if (!expiresStr || !signature) return false;

  const expected = crypto
    .createHmac("sha256", secret())
    .update(expiresStr)
    .digest("hex");

  const validSignature =
    signature.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));

  if (!validSignature) return false;
  return Date.now() < Number(expiresStr);
}

export function checkAdminPassword(password: string): boolean {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) throw new Error("ADMIN_PASSWORD is not set");
  const a = Buffer.from(password);
  const b = Buffer.from(real);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
