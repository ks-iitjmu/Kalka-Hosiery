import { NextResponse, type NextRequest } from "next/server";
import { verifyWebhookSignature, webhookConfigured } from "@/lib/razorpay";
import {
  fulfilOrder,
  failOrder,
  recordRefundOutcome,
} from "@/lib/fulfil-order";
import { sendOrderConfirmation } from "@/lib/order-email";

/**
 * Razorpay webhook — the authoritative record of payment.
 *
 * The browser callback can be lost (closed tab, dead connection, flaky
 * network), so this is what guarantees a paid order is actually recorded.
 * `fulfilOrder` claims the order atomically, so this and the callback racing
 * each other is fine, and so is Razorpay's retry behaviour.
 */
export async function POST(request: NextRequest) {
  if (!webhookConfigured) {
    // Nothing configured to verify against — refusing beats trusting.
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 503 },
    );
  }

  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  // Must be the RAW body — parsing and re-serialising changes the bytes and
  // invalidates the HMAC.
  const rawBody = await request.text();

  if (!verifyWebhookSignature(rawBody, signature)) {
    console.warn("[razorpay webhook] signature mismatch");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string } };
      refund?: {
        entity?: { id?: string; payment_id?: string; status?: string };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed payload" }, { status: 400 });
  }

  // --- Refund outcomes -----------------------------------------------------
  // Razorpay is the authority on whether a refund actually settled, so its
  // word overrides whatever the admin action optimistically recorded.
  const refund = event.payload?.refund?.entity;

  if (refund?.payment_id && event.event?.startsWith("refund.")) {
    try {
      await recordRefundOutcome({
        paymentId: refund.payment_id,
        refundId: refund.id,
        event: event.event,
      });
    } catch (error) {
      console.error("[razorpay webhook] refund update failed", error);
      return NextResponse.json({ error: "Processing failed" }, { status: 500 });
    }

    return NextResponse.json({ received: true });
  }

  const payment = event.payload?.payment?.entity;
  const razorpayOrderId = payment?.order_id;
  const razorpayPaymentId = payment?.id;

  if (!razorpayOrderId || !razorpayPaymentId) {
    // Acknowledge events we don't act on, so Razorpay stops retrying them
    return NextResponse.json({ received: true });
  }

  try {
    if (event.event === "payment.captured" || event.event === "order.paid") {
      const result = await fulfilOrder({ razorpayOrderId, razorpayPaymentId });

      if (result.ok && result.order && result.reason !== "already-fulfilled") {
        await sendOrderConfirmation(result.order);
      }
    } else if (event.event === "payment.failed") {
      await failOrder(razorpayOrderId);
    }
  } catch (error) {
    console.error("[razorpay webhook] handler failed", error);
    // A 500 tells Razorpay to retry, which is what we want for a transient
    // database problem.
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
