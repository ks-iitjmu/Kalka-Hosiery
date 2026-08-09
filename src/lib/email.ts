import "server-only";

import { Resend } from "resend";
import { optional } from "./env";

/**
 * Email sending, with a deliberate development escape hatch: when
 * RESEND_API_KEY is unset the message is logged to the terminal instead of
 * failing. That keeps password reset testable before the Resend account exists
 * — you copy the link out of the dev server output.
 */

const apiKey = optional("RESEND_API_KEY");
const from = optional("EMAIL_FROM", "onboarding@resend.dev");

const resend = apiKey ? new Resend(apiKey) : null;

export type SendResult = { sent: boolean; error?: string };

export async function sendEmail(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendResult> {
  if (!resend) {
    console.info(
      `\n──── EMAIL (not sent — RESEND_API_KEY unset) ────\n` +
        `To:      ${options.to}\n` +
        `Subject: ${options.subject}\n\n` +
        `${options.text}\n` +
        `────────────────────────────────────────────────\n`,
    );
    return { sent: false };
  }

  try {
    const { error } = await resend.emails.send({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    if (error) {
      console.error("[email] send failed", error);
      return { sent: false, error: error.message };
    }

    return { sent: true };
  } catch (error) {
    console.error("[email] send threw", error);
    return { sent: false, error: "Email service unavailable" };
  }
}

/** Minimal branded wrapper — email clients are not browsers, so no CSS files. */
export function emailLayout(options: {
  businessName: string;
  heading: string;
  bodyHtml: string;
}) {
  return `<!doctype html>
<html><body style="margin:0;padding:32px 16px;background:#0a0e1a;font-family:Helvetica,Arial,sans-serif;color:#f5f1e8">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;border:1px solid #1f2942;background:#131a2b">
    <tr><td style="padding:32px 32px 0">
      <p style="margin:0;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#c9a227">
        ${escapeHtml(options.businessName)}
      </p>
      <h1 style="margin:20px 0 0;font-size:26px;font-weight:400;color:#f5f1e8">
        ${escapeHtml(options.heading)}
      </h1>
      <div style="width:56px;height:1px;margin:24px 0 0;background:#c9a227"></div>
    </td></tr>
    <tr><td style="padding:24px 32px 36px;font-size:15px;line-height:1.7;color:#c9c6bd">
      ${options.bodyHtml}
    </td></tr>
  </table>
</body></html>`;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
