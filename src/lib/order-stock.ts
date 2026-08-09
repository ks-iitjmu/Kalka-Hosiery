import "server-only";

import { Product } from "@/models/Product";
import type { IOrder } from "@/models/Order";

/**
 * Stock movements for an order, in one place so the admin panel, a customer
 * cancellation and payment fulfilment can never drift apart.
 *
 * `order.stockAdjustedAt` is the single source of truth for "are this order's
 * items currently off the shelf?". Every caller must check it before moving
 * stock and set or clear it afterwards.
 */

export type OrderItem = IOrder["items"][number];

/** Puts the given items back into stock. */
export async function returnStock(items: OrderItem[]): Promise<void> {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.productId },
      { $inc: { "variants.$[variant].stock": item.qty } },
      { arrayFilters: [{ "variant._id": item.variantId }] },
    );
  }
}

/**
 * Takes an order's items out of stock, refusing any line that would go
 * negative. Reports which lines succeeded so a partial run can be rolled back
 * precisely — returning every line would credit stock that was never taken.
 */
export async function takeStock(
  order: IOrder,
): Promise<{ taken: OrderItem[]; shortfalls: string[] }> {
  const taken: OrderItem[] = [];
  const shortfalls: string[] = [];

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
      shortfalls.push(`${item.name} (${item.variantLabel}) × ${item.qty}`);
    } else {
      taken.push(item);
    }
  }

  return { taken, shortfalls };
}
