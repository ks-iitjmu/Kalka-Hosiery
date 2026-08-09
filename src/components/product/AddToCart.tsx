"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { VariantPicker } from "@/components/product/VariantPicker";
import { useCartStore } from "@/lib/cart-store";
import { formatPrice } from "@/lib/utils";
import type { ProductDetail } from "@/lib/queries";

export function AddToCart({ product }: { product: ProductDetail }) {
  // Open on the first variant that's actually buyable, so the page doesn't
  // greet the customer with a sold-out size.
  const firstAvailable =
    product.variants.find((v) => v.stock > 0) ?? product.variants[0];

  const [variant, setVariant] = useState(firstAvailable);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const add = useCartStore((state) => state.add);
  const linesInCart = useCartStore((state) => state.lines);

  const image = product.images[0]?.url;
  const soldOut = variant.stock <= 0;

  // Respect what's already in the cart when capping the quantity stepper
  const alreadyInCart =
    linesInCart.find((line) => line.variantId === variant._id)?.qty ?? 0;
  const remaining = Math.max(0, variant.stock - alreadyInCart);
  const maxQty = Math.min(remaining, 10);

  function handleAdd() {
    if (soldOut || maxQty < 1) return;

    add(
      {
        productId: product._id,
        variantId: variant._id,
        slug: product.slug,
        name: product.name,
        variantLabel: variant.label,
        price: variant.price,
        image,
      },
      Math.min(qty, maxQty),
    );

    setAdded(true);
    setQty(1);
    window.setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="font-display text-4xl text-gold">
          {formatPrice(variant.price)}
        </span>
        {variant.mrp && variant.mrp > variant.price && (
          <>
            <span className="text-lg text-slate line-through">
              {formatPrice(variant.mrp)}
            </span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-success">
              Save {Math.round((1 - variant.price / variant.mrp) * 100)}%
            </span>
          </>
        )}
      </div>

      {product.variants.length > 1 && (
        <div className="mt-10">
          <VariantPicker
            variants={product.variants}
            selected={variant}
            onSelect={(next) => {
              setVariant(next);
              setQty(1);
            }}
          />
        </div>
      )}

      <div className="mt-9">
        <StockNote stock={variant.stock} remaining={remaining} />
      </div>

      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-14 w-fit items-center border border-line">
          <StepperButton
            label="Decrease quantity"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
          >
            <Minus className="size-4" />
          </StepperButton>
          <span className="w-12 text-center font-display text-xl text-ivory">
            {qty}
          </span>
          <StepperButton
            label="Increase quantity"
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            disabled={qty >= maxQty}
          >
            <Plus className="size-4" />
          </StepperButton>
        </div>

        <Button
          size="lg"
          onClick={handleAdd}
          disabled={soldOut || maxQty < 1}
          className="h-14 flex-1 sm:flex-none"
        >
          {added ? (
            <>
              <Check className="size-4" />
              Added
            </>
          ) : (
            <>
              <ShoppingBag className="size-4" />
              {soldOut ? "Sold out" : "Add to Cart"}
            </>
          )}
        </Button>
      </div>

      {alreadyInCart > 0 && (
        <p className="mt-5 text-sm text-slate">
          {alreadyInCart} already in your{" "}
          <Link href="/cart" className="link-underline text-gold">
            cart
          </Link>
          .
        </p>
      )}
    </div>
  );
}

function StockNote({ stock, remaining }: { stock: number; remaining: number }) {
  if (stock <= 0) {
    return (
      <p className="text-sm text-danger">
        Out of stock — call the shop and we will tell you when it is back.
      </p>
    );
  }

  if (remaining <= 0) {
    return (
      <p className="text-sm text-slate">
        You already have every one we have in your cart.
      </p>
    );
  }

  if (stock <= 5) {
    return (
      <p className="text-sm text-gold">
        Only {stock} left — {remaining} still available to add.
      </p>
    );
  }

  return <p className="text-sm text-success">In stock, ready to dispatch.</p>;
}

function StepperButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-14 items-center justify-center text-ivory/70 transition-colors hover:text-gold disabled:opacity-30 disabled:hover:text-ivory/70"
    >
      {children}
    </button>
  );
}
