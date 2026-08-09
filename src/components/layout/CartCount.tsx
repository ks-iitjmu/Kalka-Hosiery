"use client";

import { useCartStore, cartCount } from "@/lib/cart-store";

/**
 * The cart badge.
 *
 * The server always renders an empty cart, so showing a count before
 * localStorage has been read would be a hydration mismatch. `ready` gates it:
 * nothing renders until the store has rehydrated in the browser.
 */
export function CartCount() {
  const ready = useCartStore((state) => state.ready);
  const count = useCartStore((state) => cartCount(state.lines));

  if (!ready || count === 0) return null;

  return (
    <span className="absolute -right-0.5 -top-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold leading-4.5 text-ink">
      {count > 99 ? "99+" : count}
    </span>
  );
}
