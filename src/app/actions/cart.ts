"use server";

import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { getSiteSettings } from "@/lib/queries";
import { calculateShipping } from "@/lib/shipping";

/**
 * Re-prices the cart against the database.
 *
 * The browser's cart is a convenience copy — prices and stock in localStorage
 * can be weeks stale, or edited by hand. This returns the authoritative view so
 * the cart page shows what will actually be charged, and flags anything that
 * changed since the customer added it.
 *
 * Checkout performs the same recalculation independently; this is about being
 * honest on screen, not about trust.
 */

export type CartRequestLine = {
  productId: string;
  variantId: string;
  qty: number;
};

export type PricedLine = {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  variantLabel: string;
  image?: string;
  /** Authoritative price from the database. */
  price: number;
  mrp?: number;
  /** Quantity actually purchasable, after clamping to available stock. */
  qty: number;
  requestedQty: number;
  stock: number;
};

export type CartSummary = {
  lines: PricedLine[];
  /** Lines dropped because the product or variant no longer exists. */
  removed: { name?: string; variantId: string }[];
  subtotal: number;
  shipping: number;
  total: number;
  freeShippingAbove: number;
  shippingFlatRate: number;
  /** True when any price differs from what the browser had stored. */
  repriced: boolean;
};

export async function priceCart(
  requested: CartRequestLine[],
  clientPrices: Record<string, number> = {},
): Promise<CartSummary> {
  const settings = await getSiteSettings();

  const empty: CartSummary = {
    lines: [],
    removed: [],
    subtotal: 0,
    shipping: 0,
    total: 0,
    freeShippingAbove: settings.freeShippingAbove,
    shippingFlatRate: settings.shippingFlatRate,
    repriced: false,
  };

  if (requested.length === 0) return empty;

  await connectDB();

  const products = await Product.find({
    _id: { $in: requested.map((line) => line.productId) },
    isActive: true,
  })
    .select("name slug images variants isActive")
    .lean();

  const byId = new Map(products.map((product) => [String(product._id), product]));

  const lines: PricedLine[] = [];
  const removed: CartSummary["removed"] = [];
  let repriced = false;

  for (const line of requested) {
    const product = byId.get(line.productId);
    const variant = product?.variants.find(
      (v) => String(v._id) === line.variantId,
    );

    // Product was deleted, hidden, or the variant was removed in the admin
    if (!product || !variant) {
      removed.push({ name: product?.name, variantId: line.variantId });
      continue;
    }

    // Someone else bought the last ones since this was added
    if (variant.stock <= 0) {
      removed.push({ name: product.name, variantId: line.variantId });
      continue;
    }

    const qty = Math.max(1, Math.min(line.qty, variant.stock));

    if (clientPrices[line.variantId] !== undefined &&
        clientPrices[line.variantId] !== variant.price) {
      repriced = true;
    }

    lines.push({
      productId: String(product._id),
      variantId: String(variant._id),
      slug: product.slug,
      name: product.name,
      variantLabel: variant.label,
      image: product.images[0]?.url,
      price: variant.price,
      mrp: variant.mrp,
      qty,
      requestedQty: line.qty,
      stock: variant.stock,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const shipping = calculateShipping(subtotal, settings);

  return {
    lines,
    removed,
    subtotal,
    shipping,
    total: subtotal + shipping,
    freeShippingAbove: settings.freeShippingAbove,
    shippingFlatRate: settings.shippingFlatRate,
    repriced,
  };
}
