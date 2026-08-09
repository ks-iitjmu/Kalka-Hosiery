import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";
import { optional } from "./env";

/**
 * Razorpay wiring.
 *
 * Amounts are handled in paise (₹1 = 100 paise) at the API boundary and in
 * whole rupees everywhere else, so the conversion happens in exactly one place.
 */

const keyId = optional("RAZORPAY_KEY_ID");
const keySecret = optional("RAZORPAY_KEY_SECRET");
const webhookSecret = optional("RAZORPAY_WEBHOOK_SECRET");

export const razorpayConfigured = Boolean(keyId && keySecret);

/** Safe to send to the browser — the key id is public by design. */
export const razorpayKeyId = keyId;

let client: Razorpay | null = null;

function getClient(): Razorpay {
  if (!razorpayConfigured) {
    throw new Error(
      "Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env.local.",
    );
  }
  client ??= new Razorpay({ key_id: keyId, key_secret: keySecret });
  return client;
}

export const toPaise = (rupees: number) => Math.round(rupees * 100);

export async function createRazorpayOrder(options: {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number }> {
  const order = await getClient().orders.create({
    amount: toPaise(options.amountInRupees),
    currency: "INR",
    receipt: options.receipt,
    notes: options.notes,
  });

  return { id: order.id, amount: Number(order.amount) };
}

/**
 * Refunds a payment in full, back to however the customer paid.
 *
 * `speed: "normal"` uses the free settlement route — the money reaches the
 * customer in 5–7 working days rather than instantly, which is the right
 * default for a small shop. Razorpay charges for "optimum".
 */
export async function refundPayment(options: {
  paymentId: string;
  amountInRupees: number;
  notes?: Record<string, string>;
}): Promise<{ id: string; status: string; amount: number }> {
  const refund = await getClient().payments.refund(options.paymentId, {
    amount: toPaise(options.amountInRupees),
    speed: "normal",
    notes: options.notes,
  });

  return {
    id: refund.id,
    status: String(refund.status),
    amount: Number(refund.amount),
  };
}

/**
 * Constant-time comparison. A plain `===` on an HMAC leaks timing information
 * that can, in principle, be used to forge a valid signature byte by byte.
 */
function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, "utf8");
  const bufferB = Buffer.from(b, "utf8");
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

/** Verifies the signature the browser hands back after a successful payment. */
export function verifyPaymentSignature(options: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  if (!keySecret) return false;

  const expected = createHmac("sha256", keySecret)
    .update(`${options.razorpayOrderId}|${options.razorpayPaymentId}`)
    .digest("hex");

  return safeEqual(expected, options.signature);
}

/**
 * Verifies a webhook against the RAW request body. Re-serialising parsed JSON
 * would change byte-for-byte spacing and break the signature, so callers must
 * pass the untouched text.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string,
): boolean {
  if (!webhookSecret) return false;

  const expected = createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  return safeEqual(expected, signature);
}

export const webhookConfigured = Boolean(webhookSecret);
