/**
 * Central place for environment variables.
 *
 * Fail loudly at the point of use rather than silently connecting to
 * `undefined` — a missing MONGODB_URI should be an obvious error message, not a
 * confusing timeout.
 */

export function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value;
}

export function optional(name: string, fallback = ""): string {
  const value = process.env[name];
  // A variable set to an empty string is not configured. `??` would hand that
  // "" straight back and the failure would surface far from its cause — an
  // empty NEXT_PUBLIC_SITE_URL once broke a deployment with "Invalid URL"
  // rather than saying which variable was blank.
  return value === undefined || value === "" ? fallback : value;
}

/**
 * The site's canonical origin, without a trailing slash.
 *
 * Falls back to the domain Vercel injects into every build and function, so a
 * deployment still produces correct absolute URLs in its sitemap, OG tags and
 * emails when nobody has set NEXT_PUBLIC_SITE_URL yet. Localhost is the last
 * resort, which is right for development and obviously wrong in production —
 * better an evidently wrong URL than a silently plausible one.
 */
export function siteUrl(): string {
  const explicit = optional("NEXT_PUBLIC_SITE_URL");
  if (explicit) return explicit.replace(/\/+$/, "");

  const vercel =
    optional("VERCEL_PROJECT_PRODUCTION_URL") || optional("VERCEL_URL");
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;

  return "http://localhost:3000";
}

export const isProd = process.env.NODE_ENV === "production";
