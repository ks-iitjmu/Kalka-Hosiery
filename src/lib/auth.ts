import "server-only";

import { cookies } from "next/headers";
import { connectDB } from "./db";
import { User, type IUser } from "@/models/User";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./auth-edge";

/**
 * Database-backed session handling.
 *
 * The cookie carries a signed JWT, so knowing *who* a request is from needs no
 * database lookup — that's what lets middleware run at the edge. Anything that
 * must be authoritative (does this user still exist? are they still an admin?
 * was the password just reset?) goes through `getCurrentUser` below.
 *
 * Token primitives live in `auth-edge.ts`; re-exported here so callers have one
 * import.
 */

export {
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
  type SessionPayload,
};

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** The claims in the cookie. Fast, but not proof the user still exists. */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return token ? verifySessionToken(token) : null;
}

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "customer" | "admin";
};

/**
 * The authoritative check: confirms the user still exists and that the session
 * predates no password reset. Every Server Action and route handler that acts
 * on a user's behalf must call this — middleware is only a redirect helper.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  if (!session) return null;

  await connectDB();
  const user = await User.findById(session.userId)
    .select("name email phone role sessionsValidFrom")
    .lean<Pick<IUser, "_id" | "name" | "email" | "phone" | "role" | "sessionsValidFrom">>();

  if (!user) return null;

  // Password was changed after this token was issued — reject it.
  if (user.sessionsValidFrom.getTime() > session.issuedFor) return null;

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

export class AuthError extends Error {
  constructor(message = "You need to be signed in to do that.") {
    super(message);
    this.name = "AuthError";
  }
}

/** Throws rather than redirecting, so callers choose the response. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError();
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    // Same message either way — don't reveal that an admin area exists.
    throw new AuthError("Not found.");
  }
  return user;
}
