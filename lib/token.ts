import type { Session } from "./types";

function secret() {
  return process.env.DEMO_AUTH_SECRET || "aim-demo-preview-secret-change-me";
}

function bytesToB64url(bytes: Uint8Array) {
  let bin = "";
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlToBytes(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hmac(value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return bytesToB64url(new Uint8Array(sig));
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

export async function sealSession(session: Omit<Session, "exp">, maxAgeMs = 1000 * 60 * 60 * 24 * 14) {
  const payload = bytesToB64url(new TextEncoder().encode(JSON.stringify({ ...session, exp: Date.now() + maxAgeMs })));
  const sig = await hmac(payload);
  return `${payload}.${sig}`;
}

export async function readToken(token: string | undefined | null): Promise<Session | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = await hmac(payload);
  if (!safeEqual(sig, expected)) return null;
  try {
    const session = JSON.parse(new TextDecoder().decode(b64urlToBytes(payload))) as Session;
    if (!session.exp || session.exp < Date.now()) return null;
    if (session.role !== "admin" && session.role !== "client") return null;
    return session;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = "aim_session";
