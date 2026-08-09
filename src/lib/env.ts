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
  return process.env[name] ?? fallback;
}

export const isProd = process.env.NODE_ENV === "production";
