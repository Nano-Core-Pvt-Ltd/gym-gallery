/**
 * Lightweight signed-cookie session. Runs on the standard Web Crypto API so the
 * same helpers can be used from `proxy.ts` and from route handlers.
 */

const encoder = new TextEncoder();

export const SESSION_COOKIE = "gym_session";
export const SESSION_MAX_AGE = 60 * 24 * 60 * 60; // 60 days

function appSecret(): string {
  return process.env.APP_SECRET ?? "gym-gallery-dev-secret";
}

/** The shared PIN that unlocks the gallery. */
export function expectedPin(): string {
  return process.env.GYM_PIN ?? "1234";
}

function toHex(buffer: ArrayBuffer): string {
  let out = "";
  for (const byte of new Uint8Array(buffer)) {
    out += byte.toString(16).padStart(2, "0");
  }
  return out;
}

async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(appSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return toHex(signature);
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createSessionToken(): Promise<string> {
  const payload = String(Date.now() + SESSION_MAX_AGE * 1000);
  return `${payload}.${await sign(payload)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;

  const expiresAt = Number(payload);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;

  return safeEqual(signature, await sign(payload));
}
