"use server";

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import {
  clearSessionCookie,
  createSessionToken,
  setSessionCookie,
} from "@/lib/auth";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/email";
import { getSiteSettings } from "@/lib/queries";
import { optional } from "@/lib/env";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation";

export type AuthState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string>;
};

const BCRYPT_COST = 12;
const RESET_TOKEN_TTL_MINUTES = 60;

/** Best-effort client IP for rate limiting. */
async function clientIp(): Promise<string> {
  const headerList = await headers();
  return (
    headerList.get("x-forwarded-for")?.split(",")[0].trim() ||
    headerList.get("x-real-ip") ||
    "unknown"
  );
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

/**
 * `next` comes from the URL, so it could be an absolute link to another site.
 * Only same-site paths are allowed through — otherwise signing in could bounce
 * a customer to an attacker's page that looks like ours.
 */
function safeRedirect(next: unknown, fallback: string): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

// --- Register ---------------------------------------------------------------

export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the form.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  const limit = rateLimit(`register:${await clientIp()}`, 5, 15 * 60);
  if (!limit.ok) {
    return {
      status: "error",
      message: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.`,
    };
  }

  const { name, email, phone, password } = parsed.data;

  await connectDB();

  if (await User.exists({ email })) {
    // Registration inherently reveals whether an email is taken — there's no
    // way around it — so at least make the message useful.
    return {
      status: "error",
      message: "An account with this email already exists. Sign in instead.",
      errors: { email: "Already registered" },
    };
  }

  const user = await User.create({
    name,
    email,
    phone,
    passwordHash: await bcrypt.hash(password, BCRYPT_COST),
    // `role` is never read from formData — new accounts are always customers.
    role: "customer",
  });

  await setSessionCookie(
    await createSessionToken({
      userId: String(user._id),
      role: user.role,
      name: user.name,
      issuedFor: user.sessionsValidFrom.getTime(),
    }),
  );

  redirect(safeRedirect(formData.get("next"), "/account"));
}

// --- Login ------------------------------------------------------------------

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the form.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  const { email, password } = parsed.data;
  const ip = await clientIp();

  // Limit on IP *and* on the email being targeted, so one attacker can't spread
  // an attack across accounts, and one account can't be locked from many IPs.
  const byIp = rateLimit(`login:ip:${ip}`, 10, 15 * 60);
  const byEmail = rateLimit(`login:email:${email}`, 8, 15 * 60);

  if (!byIp.ok || !byEmail.ok) {
    return {
      status: "error",
      message: "Too many sign-in attempts. Please wait a few minutes.",
    };
  }

  await connectDB();
  const user = await User.findOne({ email }).select("+passwordHash");

  // Always run a hash comparison, even when no user was found, so the response
  // time doesn't reveal which emails are registered.
  const hash = user?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv";
  const valid = await bcrypt.compare(password, hash);

  if (!user || !valid) {
    return {
      status: "error",
      message: "That email and password do not match.",
    };
  }

  resetRateLimit(`login:email:${email}`);

  await setSessionCookie(
    await createSessionToken({
      userId: String(user._id),
      role: user.role,
      name: user.name,
      issuedFor: user.sessionsValidFrom.getTime(),
    }),
  );

  const fallback = user.role === "admin" ? "/admin" : "/account";
  redirect(safeRedirect(formData.get("next"), fallback));
}

// --- Logout -----------------------------------------------------------------

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/");
}

// --- Forgot password --------------------------------------------------------

export async function forgotPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  // Identical response in every branch below — success, unknown email, or
  // rate-limited — so this form can't be used to discover who has an account.
  const genericSuccess: AuthState = {
    status: "success",
    message:
      "If an account exists for that email, we have sent a reset link. It expires in an hour.",
  };

  if (!parsed.success) {
    return {
      status: "error",
      message: "Enter a valid email address.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  const { email } = parsed.data;

  const limit = rateLimit(`forgot:${email}`, 3, 15 * 60);
  if (!limit.ok) return genericSuccess;

  await connectDB();
  const user = await User.findOne({ email });
  if (!user) return genericSuccess;

  // Only the hash is stored — a leaked database can't be used to reset anyone's
  // password, because the raw token exists solely in the emailed link.
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");

  user.resetToken = {
    hash: tokenHash,
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000),
  };
  await user.save();

  const settings = await getSiteSettings();
  const siteUrl = optional("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
  const link = `${siteUrl}/reset-password/${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: `Reset your ${settings.businessName} password`,
    text:
      `Someone asked to reset the password for your ${settings.businessName} account.\n\n` +
      `${link}\n\nThis link expires in ${RESET_TOKEN_TTL_MINUTES} minutes. ` +
      `If it wasn't you, ignore this email — nothing has changed.`,
    html: emailLayout({
      businessName: settings.businessName,
      heading: "Reset your password",
      bodyHtml:
        `<p style="margin:0 0 20px">Someone asked to reset the password for your account.</p>` +
        `<p style="margin:0 0 28px"><a href="${escapeHtml(link)}" style="display:inline-block;padding:14px 28px;background:#c9a227;color:#0a0e1a;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase">Choose a new password</a></p>` +
        `<p style="margin:0 0 8px;font-size:13px;color:#8b92a5">This link expires in ${RESET_TOKEN_TTL_MINUTES} minutes.</p>` +
        `<p style="margin:0;font-size:13px;color:#8b92a5">If it wasn't you, ignore this email — nothing has changed.</p>`,
    }),
  });

  return genericSuccess;
}

// --- Reset password ---------------------------------------------------------

export async function resetPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the form.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  const { token, password } = parsed.data;

  const limit = rateLimit(`reset:${await clientIp()}`, 10, 15 * 60);
  if (!limit.ok) {
    return { status: "error", message: "Too many attempts. Please wait." };
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");

  await connectDB();
  const user = await User.findOne({
    "resetToken.hash": tokenHash,
    "resetToken.expiresAt": { $gt: new Date() },
  }).select("+resetToken +passwordHash");

  if (!user) {
    return {
      status: "error",
      message: "That reset link has expired or has already been used.",
    };
  }

  user.passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  // Single use: clear the token so the same link can't be replayed.
  user.resetToken = undefined;
  // Invalidate every session issued before now, including any the attacker
  // might be holding.
  user.sessionsValidFrom = new Date();
  await user.save();

  await setSessionCookie(
    await createSessionToken({
      userId: String(user._id),
      role: user.role,
      name: user.name,
      issuedFor: user.sessionsValidFrom.getTime(),
    }),
  );

  redirect("/account");
}
