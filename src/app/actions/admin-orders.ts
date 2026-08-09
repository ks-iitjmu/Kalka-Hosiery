"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Order, ORDER_STATUSES, type OrderStatus } from "@/models/Order";
import { returnStock, takeStock } from "@/lib/order-stock";

/**
 * Moves an order through its lifecycle, keeping stock in step.
 *
 * `stockAdjustedAt` is the single source of truth for "has this order's stock
 * been taken off the shelf?". Cancelling puts it back and clears the flag;
 * un-cancelling takes it out again and re-sets it. Both directions are guarded
 * by that flag, so repeated clicks can't double-count in either direction.
 */
export async function setOrderStatusAction(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as OrderStatus;

  if (!id || !ORDER_STATUSES.includes(status)) return;

  await connectDB();

  const order = await Order.findById(id);
  if (!order) return;
  if (order.status === status) return;

  const wasCancelled = order.status === "cancelled";
  const nowCancelled = status === "cancelled";

  if (nowCancelled && !wasCancelled) {
    // Record who called it off, so the refund queue can show whether the
    // customer asked or the shop decided.
    order.cancelledBy = "admin";
    order.cancelledAt = new Date();
  }

  if (nowCancelled && !wasCancelled && order.stockAdjustedAt) {
    // Cancelling a fulfilled order: put every item back on the shelf.
    await returnStock(order.items);
    order.stockAdjustedAt = undefined;
  } else if (wasCancelled && !nowCancelled && order.paymentStatus === "paid") {
    // Un-cancelling a paid order. Without this the order goes live again while
    // its items are still counted as available — the shop would oversell them.
    if (!order.stockAdjustedAt) {
      const { taken, shortfalls } = await takeStock(order);

      if (shortfalls.length > 0) {
        // Refuse rather than reinstating an order that can't be fulfilled.
        // Roll back only the lines that actually succeeded — returning every
        // line would credit stock that was never taken.
        await returnStock(taken);
        console.error(
          `[setOrderStatusAction] Refused to reinstate ${order.orderNumber}: ` +
            `not enough stock for ${shortfalls.join(", ")}.`,
        );
        return;
      }

      order.stockAdjustedAt = new Date();
    }
  }

  order.status = status;
  await order.save();

  revalidatePath("/admin/orders");
  revalidatePath("/admin/refunds");
  revalidatePath("/admin/archive");
  revalidatePath("/admin");
  revalidatePath(`/order/${order.orderNumber}`);
  revalidatePath("/account/orders");
}
