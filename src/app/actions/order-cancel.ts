"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { returnStock } from "@/lib/order-stock";
import { CUSTOMER_CANCELLABLE } from "@/lib/orders";

export type CancelState = {
  status: "idle" | "error" | "success";
  message?: string;
};

/**
 * Lets a customer call off their own order before the shop has packed it.
 *
 * Two things make this safe to expose:
 *   - The lookup is scoped by `userId`, so an order number belonging to someone
 *     else simply isn't found. There is no "check ownership afterwards" step
 *     that could be forgotten.
 *   - The status transition is claimed atomically, so a double-click can't
 *     return the same stock twice.
 *
 * Money is not touched here. A paid order moves into the admin refund queue,
 * where returning it is a deliberate act by the shop.
 */
export async function cancelOwnOrderAction(
  _prev: CancelState,
  formData: FormData,
): Promise<CancelState> {
  const user = await requireUser();

  const orderNumber = String(formData.get("orderNumber") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);

  if (!orderNumber) {
    return { status: "error", message: "Missing order number." };
  }

  await connectDB();

  // Atomic claim: only succeeds while the order is still cancellable AND
  // belongs to this customer.
  const order = await Order.findOneAndUpdate(
    {
      orderNumber,
      userId: user.id,
      status: { $in: CUSTOMER_CANCELLABLE },
    },
    {
      $set: {
        status: "cancelled",
        cancelledBy: "customer",
        cancelledAt: new Date(),
        ...(reason ? { cancellationReason: reason } : {}),
      },
    },
    { returnDocument: "after" },
  );

  if (!order) {
    // Either not theirs, not real, or already past the point of no return.
    // Deliberately one message — it must not reveal whether someone else's
    // order number exists.
    const own = await Order.findOne({ orderNumber, userId: user.id })
      .select("status")
      .lean();

    if (!own) return { status: "error", message: "Order not found." };

    return {
      status: "error",
      message:
        own.status === "cancelled"
          ? "This order is already cancelled."
          : "This order has already been packed, so it can't be cancelled here. Please ring the shop and we'll sort it out.",
    };
  }

  // Put the garments back on the shelf if they had been taken off.
  if (order.stockAdjustedAt) {
    await returnStock(order.items);
    order.stockAdjustedAt = undefined;
    await order.save();
  }

  revalidatePath("/account/orders");
  revalidatePath(`/order/${orderNumber}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin/refunds");
  revalidatePath("/admin");

  return {
    status: "success",
    message:
      order.paymentStatus === "paid"
        ? "Your order is cancelled. We'll return the money to the way you paid — it usually takes 5–7 working days."
        : "Your order is cancelled.",
  };
}
