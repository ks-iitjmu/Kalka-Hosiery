"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { priceCart, type CartSummary } from "@/app/actions/cart";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { useCartStore } from "@/lib/cart-store";
import { amountToFreeShipping } from "@/lib/shipping";
import { formatPrice } from "@/lib/utils";

export function CartView({ signedIn }: { signedIn: boolean }) {
  const ready = useCartStore((state) => state.ready);
  const lines = useCartStore((state) => state.lines);
  const setQty = useCartStore((state) => state.setQty);
  const remove = useCartStore((state) => state.remove);

  const [summary, setSummary] = useState<CartSummary | null>(null);
  const [pending, startTransition] = useTransition();

  // Re-price against the database whenever the cart changes. Everything shown
  // below comes from the server's answer, never from localStorage.
  useEffect(() => {
    if (!ready) return;

    const request = lines.map((line) => ({
      productId: line.productId,
      variantId: line.variantId,
      qty: line.qty,
    }));

    const clientPrices = Object.fromEntries(
      lines.map((line) => [line.variantId, line.price]),
    );

    startTransition(async () => {
      const result = await priceCart(request, clientPrices);

      // Drop anything the server says no longer exists, and clamp quantities
      // it reduced, so the badge and the page agree.
      for (const gone of result.removed) remove(gone.variantId);
      for (const line of result.lines) {
        if (line.qty !== line.requestedQty) setQty(line.variantId, line.qty);
      }

      setSummary(result);
    });
  }, [ready, lines, remove, setQty]);

  if (!ready) {
    return (
      <Container size="wide" className="py-32">
        <p className="text-center text-sm text-slate">Loading your cart…</p>
      </Container>
    );
  }

  if (lines.length === 0) {
    return (
      <Container size="narrow" className="py-32 text-center sm:py-40">
        <ShoppingBag className="mx-auto size-9 text-gold/50" strokeWidth={1.5} />
        <h1 className="display-lg mt-8 text-ivory">Your cart is empty</h1>
        <div className="rule-gold mx-auto mt-7" />
        <p className="mt-7 text-sm leading-relaxed text-slate">
          Nothing here yet. Have a look at the collection — the cardigans are
          where most people start.
        </p>
        <ButtonLink href="/products" size="lg" className="mt-10">
          Browse the Collection
        </ButtonLink>
      </Container>
    );
  }

  const toFreeShipping = summary
    ? amountToFreeShipping(summary.subtotal, summary)
    : 0;

  return (
    <Container size="wide" className="py-14 sm:py-20">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          {summary?.removed.length ? (
            <p className="mb-6 flex items-start gap-2.5 border border-danger/40 bg-danger/5 p-4 text-sm text-ivory/90">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" />
              <span>
                {summary.removed.length === 1 ? "An item was" : "Some items were"}{" "}
                removed — they sold out or are no longer available.
              </span>
            </p>
          ) : null}

          {summary?.repriced ? (
            <p className="mb-6 flex items-start gap-2.5 border border-gold/40 bg-gold/5 p-4 text-sm text-ivory/90">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-gold" />
              <span>
                Some prices have changed since you added these. The prices shown
                below are current.
              </span>
            </p>
          ) : null}

          <ul className="divide-y divide-line border-y border-line">
            {(summary?.lines ?? []).map((line) => (
              <li key={line.variantId} className="flex gap-5 py-6">
                <Link
                  href={`/products/${line.slug}`}
                  className="relative size-24 shrink-0 overflow-hidden border border-line bg-surface sm:size-28"
                >
                  {line.image && (
                    <Image
                      src={line.image}
                      alt=""
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  )}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${line.slug}`}
                        className="font-display text-xl text-ivory transition-colors hover:text-gold"
                      >
                        {line.name}
                      </Link>
                      <p className="mt-1 text-sm text-slate">
                        {line.variantLabel}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => remove(line.variantId)}
                      aria-label={`Remove ${line.name}`}
                      className="shrink-0 p-1.5 text-slate transition-colors hover:text-danger"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-4">
                    <div className="flex h-11 items-center border border-line">
                      <StepperButton
                        label="Decrease quantity"
                        disabled={line.qty <= 1}
                        onClick={() => setQty(line.variantId, line.qty - 1)}
                      >
                        <Minus className="size-3.5" />
                      </StepperButton>
                      <span className="w-10 text-center text-sm text-ivory">
                        {line.qty}
                      </span>
                      <StepperButton
                        label="Increase quantity"
                        disabled={line.qty >= line.stock}
                        onClick={() => setQty(line.variantId, line.qty + 1)}
                      >
                        <Plus className="size-3.5" />
                      </StepperButton>
                    </div>

                    <div className="text-right">
                      <p className="font-display text-xl text-gold">
                        {formatPrice(line.price * line.qty)}
                      </p>
                      {line.qty > 1 && (
                        <p className="text-xs text-slate">
                          {formatPrice(line.price)} each
                        </p>
                      )}
                    </div>
                  </div>

                  {line.stock <= 5 && (
                    <p className="mt-3 text-xs text-gold">
                      Only {line.stock} left in this size and colour.
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <Link
            href="/products"
            className="link-underline mt-8 inline-block text-[11px] uppercase tracking-[0.22em] text-gold"
          >
            Continue shopping
          </Link>
        </div>

        <div className="lg:col-span-5">
          <div className="border border-line bg-surface/40 p-7 sm:p-8 lg:sticky lg:top-28">
            <h2 className="font-display text-2xl text-ivory">Order summary</h2>
            <div className="rule-gold mt-5 mb-7" />

            <dl className="space-y-4 text-sm">
              <Row label="Subtotal">
                {summary ? formatPrice(summary.subtotal) : "—"}
              </Row>
              <Row label="Delivery">
                {!summary ? (
                  "—"
                ) : summary.shipping === 0 ? (
                  <span className="text-success">Free</span>
                ) : (
                  formatPrice(summary.shipping)
                )}
              </Row>

              <div className="border-t border-line pt-4">
                <Row label="Total" emphasis>
                  {summary ? formatPrice(summary.total) : "—"}
                </Row>
              </div>
            </dl>

            {toFreeShipping > 0 && (
              <p className="mt-6 flex items-start gap-2.5 border border-line p-3.5 text-xs leading-relaxed text-slate">
                <Truck className="mt-0.5 size-3.5 shrink-0 text-gold" />
                Spend {formatPrice(toFreeShipping)} more for free delivery.
              </p>
            )}

            <ButtonLink
              href={signedIn ? "/checkout" : "/login?next=%2Fcheckout"}
              size="lg"
              className="mt-7 w-full"
            >
              {signedIn ? "Proceed to Checkout" : "Sign In to Checkout"}
              <ArrowRight className="size-4" />
            </ButtonLink>

            {!signedIn && (
              <p className="mt-4 text-center text-xs leading-relaxed text-slate">
                You need an account to place an order. Your cart is saved.
              </p>
            )}

            <p className="mt-6 text-center text-xs text-slate/70">
              {pending ? "Checking prices…" : "Prices confirmed with the shop."}
            </p>
          </div>
        </div>
      </div>
    </Container>
  );
}

function Row({
  label,
  emphasis,
  children,
}: {
  label: string;
  emphasis?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={emphasis ? "text-ivory" : "text-slate"}>{label}</dt>
      <dd
        className={
          emphasis ? "font-display text-2xl text-gold" : "text-ivory/90"
        }
      >
        {children}
      </dd>
    </div>
  );
}

function StepperButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-11 items-center justify-center text-ivory/70 transition-colors hover:text-gold disabled:opacity-30 disabled:hover:text-ivory/70"
    >
      {children}
    </button>
  );
}
