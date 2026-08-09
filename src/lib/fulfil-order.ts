import "server-only";

import { connectDB } from "./db";
import { Order, type IOrder } from "@/models/Order";
import { Product } from "@/models/Product";

/**
 * Marks an order paid and decrements stock — exactly once.
 *
 * Two independent routes call this: the browser callback after checkout, and
 * the Razorpay webhook. Whichever arrives first wins; the other becomes a
 * no-op. That matters because the customer may close the tab before the
 * callback fires, and because webhooks are retried.
 */
export async function fulfilOrder(options: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature?: string;
}): Promise<{ ok: boolean; order?: IOrder; reason?: string }> {
  await connectDB();

  // The atomic claim: only the caller that flips paymentStatus from pending to
  // paid gets a document back, so stock can never be decremented twice.
  const order = await Order.findOneAndUpdate(
    {
      "razorpay.orderId": options.razorpayOrderId,
      paymentStatus: "pending",
    },
    {
      $set: {
        paymentStatus: "paid",
        status: "confirmed",
        paidAt: new Date(),
        stockAdjustedAt: new Date(),
        "razorpay.paymentId": options.razorpayPaymentId,
        ...(options.signature ? { "razorpay.signature": options.signature } : {}),
      },
    },
    { returnDocument: "after" },
  );

  if (!order) {
    // Either already fulfilled (fine — the other path won) or unknown id
    const existing = await Order.findOne({
      "razorpay.orderId": options.razorpayOrderId,
    });

    return existing
      ? { ok: true, order: existing, reason: "already-fulfilled" }
      : { ok: false, reason: "order-not-found" };
  }

  await decrementStock(order);

  return { ok: true, order };
}

/**
 * Decrements each variant's stock atomically, guarding against overselling:
 * the update only matches while `stock >= qty`, so two simultaneous buyers of
 * the last unit cannot both succeed.
 *
 * A shortfall here does not fail the order — the customer has already paid.
 * It's logged so the shop owner can sort it out from the dashboard.
 */
async function decrementStock(order: IOrder): Promise<void> {
  for (const item of order.items) {
    const result = await Product.updateOne(
      {
        _id: item.productId,
        variants: {
          $elemMatch: { _id: item.variantId, stock: { $gte: item.qty } },
        },
      },
      { $inc: { "variants.$[variant].stock": -item.qty } },
      {
        arrayFilters: [
          { "variant._id": item.variantId, "variant.stock": { $gte: item.qty } },
        ],
      },
    );

    if (result.modifiedCount === 0) {
      console.error(
        `[fulfilOrder] Could not reduce stock for order ${order.orderNumber}: ` +
          `${item.name} (${item.variantLabel}) × ${item.qty}. ` +
          `Stock may have run out between payment and confirmation.`,
      );
    }
  }
}

/**
 * Applies Razorpay's own verdict on a refund.
 *
 * The admin action marks a refund `processed` as soon as Razorpay accepts it,
 * but acceptance isn't settlement — a refund can still fail afterwards. This
 * lets the webhook correct the record, which is why it's allowed to move a
 * refund back out of `processed`.
 */
export async function recordRefundOutcome(options: {
  paymentId: string;
  refundId?: string;
  event: string;
}): Promise<void> {
  await connectDB();

  const failed = options.event === "refund.failed";

  await Order.updateOne(
    { "razorpay.paymentId": options.paymentId },
    {
      $set: {
        "refund.status": failed ? "failed" : "processed",
        ...(options.refundId ? { "refund.razorpayRefundId": options.refundId } : {}),
        ...(failed
          ? { "refund.error": "Razorpay reported the refund as failed." }
          : { "refund.processedAt": new Date(), "refund.error": undefined }),
      },
    },
  );
}

/** Records a failed payment attempt without touching stock. */
export async function failOrder(razorpayOrderId: string): Promise<void> {
  await connectDB();
  await Order.updateOne(
    { "razorpay.orderId": razorpayOrderId, paymentStatus: "pending" },
    { $set: { paymentStatus: "failed" } },
  );
}
