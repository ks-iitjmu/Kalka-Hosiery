import { SignJWT, jwtVerify } from "jose";

/**
 * Token primitives with no Node-only dependencies — no mongoose, no
 * `next/headers`, no `server-only`. Middleware runs in the Edge runtime and can
 * import this; `lib/auth.ts` builds the database-backed checks on top.
 */

export const SESSION_COOKIE = "session";
export const SESSION_DAYS = 30;

export type SessionPayload = {
  userId: string;
  role: "customer" | "admin";
  name: string;
  /**
   * `sessionsValidFrom` at issue time. A password reset bumps that field, which
   * makes every token minted before it fail the database check.
   */
  issuedFor: number;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "Missing AUTH_SECRET. Generate one with `openssl rand -base64 48` and add it to .env.local.",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(
  payload: SessionPayload,
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

/** Verifies signature and expiry only — cheap, and safe to run at the edge. */
export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return {
      userId: String(payload.userId),
      role: payload.role === "admin" ? "admin" : "customer",
      name: String(payload.name ?? ""),
      issuedFor: Number(payload.issuedFor ?? 0),
    };
  } catch {
    // Expired, tampered with, or signed by a different AUTH_SECRET
    return null;
  }
}
