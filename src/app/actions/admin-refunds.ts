"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { razorpayConfigured, refundPayment } from "@/lib/razorpay";
import { sendRefundConfirmation } from "@/lib/order-email";

export type RefundState = {
  status: "idle" | "error" | "success";
  message?: string;
};

/**
 * Returns the full amount a customer paid, through Razorpay, back to however
 * they paid.
 *
 * The amount is read from the order in the database — never from the form — so
 * a tampered request cannot change how much leaves the shop's account.
 *
 * Double-refund is prevented by claiming the order first: the update only
 * matches while `refund.status` is not already `processing` or `processed`, so
 * a second click finds nothing to claim and stops.
 */
export async function refundOrderAction(
  _prev: RefundState,
  formData: FormData,
): Promise<RefundState> {
  await requireAdmin();

  const orderId = String(formData.get("id") ?? "");
  if (!orderId) return { status: "error", message: "Missing order." };

  if (!razorpayConfigured) {
    return {
      status: "error",
      message: "Razorpay keys are not configured, so refunds can't be issued.",
    };
  }

  await connectDB();

  // Claim it. Only one caller can move refund.status into "processing".
  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      status: "cancelled",
      paymentStatus: "paid",
      "refund.status": { $in: ["none", "failed"] },
    },
    { $set: { "refund.status": "processing", "refund.error": undefined } },
    { returnDocument: "after" },
  );

  if (!order) {
    const existing = await Order.findById(orderId).select("refund status").lean();

    if (existing?.refund?.status === "processed") {
      return { status: "error", message: "This order has already been refunded." };
    }
    if (existing?.refund?.status === "processing") {
      return { status: "error", message: "A refund is already going through." };
    }
    return {
      status: "error",
      message: "Only a cancelled, paid order can be refunded.",
    };
  }

  const paymentId = order.razorpay?.paymentId;
  if (!paymentId) {
    await Order.updateOne(
      { _id: orderId },
      {
        $set: {
          "refund.status": "failed",
          "refund.error": "No Razorpay payment id on this order.",
        },
      },
    );
    return {
      status: "error",
      message:
        "This order has no payment reference, so it can't be refunded automatically. Refund it from the Razorpay dashboard.",
    };
  }

  try {
    const refund = await refundPayment({
      paymentId,
      // Always the recorded total — the exact amount the customer paid.
      amountInRupees: order.total,
      notes: { orderNumber: order.orderNumber },
    });

    await Order.updateOne(
      { _id: orderId },
      {
        $set: {
          "refund.status": "processed",
          "refund.razorpayRefundId": refund.id,
          "refund.amount": order.total,
          "refund.processedAt": new Date(),
          "refund.error": undefined,
        },
      },
    );

    await sendRefundConfirmation(order);

    revalidatePath("/admin/refunds");
    revalidatePath("/admin/archive");
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
    revalidatePath(`/order/${order.orderNumber}`);
    revalidatePath("/account/orders");

    return {
      status: "success",
      message: `Refunded ₹${order.total} for ${order.orderNumber}. It reaches the customer in 5–7 working days.`,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Razorpay rejected the refund.";

    // Back to "failed" rather than stuck in "processing", so it can be retried.
    await Order.updateOne(
      { _id: orderId },
      { $set: { "refund.status": "failed", "refund.error": message } },
    );

    console.error("[refundOrderAction]", order.orderNumber, error);
    revalidatePath("/admin/refunds");

    return {
      status: "error",
      message: `Refund failed: ${message}. Nothing was taken from your account — you can try again.`,
    };
  }
}

/**
 * Records a refund that was issued outside the site (by hand in the Razorpay
 * dashboard, or in cash). Keeps the queue honest without pretending the site
 * moved the money.
 */
export async function markRefundedManuallyAction(formData: FormData) {
  await requireAdmin();

  const orderId = String(formData.get("id") ?? "");
  if (!orderId) return;

  await connectDB();

  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      status: "cancelled",
      paymentStatus: "paid",
      "refund.status": { $ne: "processed" },
    },
    {
      $set: {
        "refund.status": "processed",
        "refund.processedAt": new Date(),
        "refund.error": undefined,
        "refund.razorpayRefundId": "manual",
      },
    },
    { returnDocument: "after" },
  );

  if (!order) return;

  // Amount is taken from the order, not the form
  await Order.updateOne(
    { _id: orderId },
    { $set: { "refund.amount": order.total } },
  );

  revalidatePath("/admin/refunds");
  revalidatePath("/admin/archive");
  revalidatePath("/admin");
}
