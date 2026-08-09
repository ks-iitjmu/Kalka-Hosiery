/**
 * Single source of truth for delivery cost.
 *
 * Used by the cart, the checkout summary and the server-side order total, so
 * the three can never quote different numbers. Lives outside the actions file
 * because `"use server"` modules may only export async functions.
 */
export function calculateShipping(
  subtotal: number,
  settings: { shippingFlatRate: number; freeShippingAbove: number },
): number {
  if (subtotal <= 0) return 0;
  if (settings.freeShippingAbove > 0 && subtotal >= settings.freeShippingAbove) {
    return 0;
  }
  return settings.shippingFlatRate;
}

/** How much more to spend before delivery becomes free; 0 when already free. */
export function amountToFreeShipping(
  subtotal: number,
  settings: { freeShippingAbove: number },
): number {
  if (settings.freeShippingAbove <= 0) return 0;
  return Math.max(0, settings.freeShippingAbove - subtotal);
}
