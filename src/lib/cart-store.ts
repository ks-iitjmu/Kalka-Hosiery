"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * The cart holds ids, quantities and a *display* copy of name/price/image.
 *
 * The display copy exists purely so the cart page renders without a round
 * trip. It is never trusted: checkout sends only `{productId, variantId, qty}`
 * and the server re-reads every price from MongoDB.
 */
export type CartLine = {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  variantLabel: string;
  price: number;
  image?: string;
  qty: number;
};

type CartState = {
  lines: CartLine[];
  /**
   * False until localStorage has been read. The server renders an empty cart,
   * so any count shown before rehydration would be a hydration mismatch —
   * components wait on this flag before rendering cart numbers.
   */
  ready: boolean;
  setReady: () => void;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};

/** A variant id identifies a cart line uniquely — it's unique across products. */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      ready: false,
      setReady: () => set({ ready: true }),

      add: (line, qty = 1) =>
        set((state) => {
          const existing = state.lines.find(
            (l) => l.variantId === line.variantId,
          );

          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.variantId === line.variantId ? { ...l, qty: l.qty + qty } : l,
              ),
            };
          }

          return { lines: [...state.lines, { ...line, qty }] };
        }),

      setQty: (variantId, qty) =>
        set((state) => ({
          lines:
            qty <= 0
              ? state.lines.filter((l) => l.variantId !== variantId)
              : state.lines.map((l) =>
                  l.variantId === variantId ? { ...l, qty } : l,
                ),
        })),

      remove: (variantId) =>
        set((state) => ({
          lines: state.lines.filter((l) => l.variantId !== variantId),
        })),

      clear: () => set({ lines: [] }),
    }),
    {
      name: "cart",
      // Only the lines are persisted; `ready` describes this tab's hydration.
      partialize: (state) => ({ lines: state.lines }),
      // Fires after rehydration whether or not anything was stored.
      onRehydrateStorage: () => (state) => state?.setReady(),
    },
  ),
);

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.qty, 0);
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.price * line.qty, 0);
}
