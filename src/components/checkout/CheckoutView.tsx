"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Lock, MapPin, Plus } from "lucide-react";
import Script from "next/script";
import {
  confirmPayment,
  markPaymentFailed,
  startCheckout,
} from "@/app/actions/checkout";
import { priceCart, type CartSummary } from "@/app/actions/cart";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Field } from "@/components/ui/Field";
import { useCartStore } from "@/lib/cart-store";
import { cn, formatPrice } from "@/lib/utils";
import type { SavedAddress } from "@/components/account/AddressBook";

/** Minimal shape of the Razorpay checkout widget we actually use. */
type RazorpayInstance = { open: () => void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

/**
 * The gold of whichever theme is on screen, as a hex string.
 *
 * Falls back to the dark theme's gold if the variable can't be read, so the
 * payment window is never handed an empty string.
 */
function currentGold(): string {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue("--c-gold")
    .trim();
  return value || "#c9a227";
}

export function CheckoutView({
  addresses,
  customerName,
}: {
  addresses: SavedAddress[];
  customerName: string;
}) {
  const router = useRouter();
  const ready = useCartStore((state) => state.ready);
  const lines = useCartStore((state) => state.lines);
  const clear = useCartStore((state) => state.clear);

  const [summary, setSummary] = useState<CartSummary | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<string | null>(
    addresses.find((a) => a.isDefault)?._id ?? addresses[0]?._id ?? null,
  );
  const [useNewAddress, setUseNewAddress] = useState(addresses.length === 0);
  const [scriptReady, setScriptReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Totals shown here come from the server, never from localStorage.
  // An empty cart needs no request — the empty-cart view below renders instead.
  useEffect(() => {
    if (!ready || lines.length === 0) return;

    priceCart(
      lines.map((line) => ({
        productId: line.productId,
        variantId: line.variantId,
        qty: line.qty,
      })),
    ).then(setSummary);
  }, [ready, lines]);

  async function handlePay(formData: FormData) {
    setBusy(true);
    setError(null);

    try {
      const started = await startCheckout({
        items: lines.map((line) => ({
          productId: line.productId,
          variantId: line.variantId,
          qty: line.qty,
        })),
        addressId: useNewAddress ? undefined : (selectedAddress ?? undefined),
        newAddress: useNewAddress
          ? Object.fromEntries(
              [
                "name",
                "phone",
                "line1",
                "line2",
                "city",
                "state",
                "pincode",
              ].map((key) => [key, String(formData.get(key) ?? "")]),
            )
          : undefined,
        saveAddress: formData.get("saveAddress") === "on",
      });

      if (!started.ok) {
        setError(started.error);
        setBusy(false);
        return;
      }

      if (!window.Razorpay) {
        setError("The payment window could not load. Please refresh and retry.");
        setBusy(false);
        return;
      }

      const razorpay = new window.Razorpay({
        key: started.keyId,
        amount: started.amountInPaise,
        currency: "INR",
        order_id: started.razorpayOrderId,
        name: "Order " + started.orderNumber,
        description: `${lines.length} item${lines.length === 1 ? "" : "s"}`,
        prefill: {
          name: started.customer.name,
          email: started.customer.email,
          contact: started.customer.phone,
        },
        // Razorpay renders its own window and only accepts a hex string, so the
        // token has to be resolved to a value here rather than passed as
        // var(--c-gold). Reading it at click time picks up whichever theme the
        // customer is actually looking at.
        theme: { color: currentGold() },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const confirmed = await confirmPayment({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          });

          if (confirmed.ok && confirmed.orderNumber) {
            clear();
            router.push(`/order/${confirmed.orderNumber}`);
          } else {
            // The webhook is the authoritative path, so a failure here doesn't
            // mean the payment was lost — say so rather than alarming them.
            setError(
              confirmed.error ??
                "Payment went through but we couldn't confirm it here. Check your orders in a moment.",
            );
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            void markPaymentFailed(started.razorpayOrderId);
            setBusy(false);
          },
        },
      });

      razorpay.open();
    } catch (paymentError) {
      console.error(paymentError);
      setError("Something went wrong starting the payment. Please try again.");
      setBusy(false);
    }
  }

  if (ready && lines.length === 0) {
    return (
      <Container size="narrow" className="py-32 text-center">
        <h1 className="display-lg text-ivory">Your cart is empty</h1>
        <div className="rule-gold mx-auto mt-7" />
        <p className="mt-7 text-sm text-slate">
          Add something to it before checking out.
        </p>
        <Link
          href="/products"
          className="link-underline mt-9 inline-block text-[11px] uppercase tracking-[0.22em] text-gold"
        >
          Browse the collection
        </Link>
      </Container>
    );
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setScriptReady(true)}
      />

      <Container size="wide" className="py-14 sm:py-20">
        <form action={handlePay}>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <h2 className="font-display text-3xl text-ivory">
                Delivery address
              </h2>
              <div className="rule-gold mt-5 mb-8" />

              {addresses.length > 0 && (
                <ul className="space-y-3">
                  {addresses.map((address) => (
                    <li key={address._id}>
                      <label
                        className={cn(
                          "flex cursor-pointer gap-4 border p-5 transition-colors",
                          !useNewAddress && selectedAddress === address._id
                            ? "border-gold bg-gold/5"
                            : "border-line hover:border-slate",
                        )}
                      >
                        <input
                          type="radio"
                          name="addressChoice"
                          checked={
                            !useNewAddress && selectedAddress === address._id
                          }
                          onChange={() => {
                            setSelectedAddress(address._id);
                            setUseNewAddress(false);
                          }}
                          className="mt-1 size-4 shrink-0 accent-gold"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-ivory">
                            {address.name}
                            {address.label && (
                              <span className="ml-2 text-xs uppercase tracking-wider text-slate">
                                {address.label}
                              </span>
                            )}
                          </p>
                          <p className="mt-1.5 text-sm leading-relaxed text-slate">
                            {address.line1}
                            {address.line2 && `, ${address.line2}`}
                            <br />
                            {address.city}, {address.state} {address.pincode}
                            <br />
                            {address.phone}
                          </p>
                        </div>
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              {!useNewAddress ? (
                <button
                  type="button"
                  onClick={() => setUseNewAddress(true)}
                  className="mt-4 flex items-center gap-2 border border-line px-5 py-3 text-[11px] uppercase tracking-[0.18em] text-slate transition-colors hover:border-gold/50 hover:text-gold"
                >
                  <Plus className="size-4" />
                  Deliver somewhere else
                </button>
              ) : (
                <div
                  className={cn(
                    "border border-gold/40 p-6 sm:p-7",
                    addresses.length > 0 && "mt-4",
                  )}
                >
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <h3 className="flex items-center gap-2 font-display text-xl text-ivory">
                      <MapPin className="size-4 text-gold" />
                      New address
                    </h3>
                    {addresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setUseNewAddress(false)}
                        className="text-[11px] uppercase tracking-[0.18em] text-slate hover:text-gold"
                      >
                        Use a saved one
                      </button>
                    )}
                  </div>

                  <div className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        name="name"
                        label="Recipient's name"
                        defaultValue={customerName}
                        required
                      />
                      <Field name="phone" label="Phone" type="tel" required />
                    </div>
                    <Field name="line1" label="Address line 1" required />
                    <Field name="line2" label="Address line 2 (optional)" />
                    <div className="grid gap-5 sm:grid-cols-3">
                      <Field name="city" label="City" required />
                      <Field name="state" label="State" required />
                      <Field name="pincode" label="PIN code" required />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate">
                      <input
                        type="checkbox"
                        name="saveAddress"
                        defaultChecked
                        className="size-4 accent-gold"
                      />
                      Save this address for next time
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="border border-line bg-surface/40 p-7 sm:p-8 lg:sticky lg:top-28">
                <h2 className="font-display text-2xl text-ivory">
                  Your order
                </h2>
                <div className="rule-gold mt-5 mb-7" />

                <ul className="space-y-4">
                  {(summary?.lines ?? []).map((line) => (
                    <li key={line.variantId} className="flex gap-4">
                      <div className="relative size-16 shrink-0 overflow-hidden border border-line bg-ink">
                        {line.image && (
                          <Image
                            src={line.image}
                            alt=""
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ivory">
                          {line.name}
                        </p>
                        <p className="text-xs text-slate">
                          {line.variantLabel} × {line.qty}
                        </p>
                      </div>
                      <p className="whitespace-nowrap text-sm text-ivory/90">
                        {formatPrice(line.price * line.qty)}
                      </p>
                    </li>
                  ))}
                </ul>

                <dl className="mt-7 space-y-3.5 border-t border-line pt-6 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate">Subtotal</dt>
                    <dd className="text-ivory/90">
                      {summary ? formatPrice(summary.subtotal) : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate">Delivery</dt>
                    <dd className="text-ivory/90">
                      {!summary
                        ? "—"
                        : summary.shipping === 0
                          ? "Free"
                          : formatPrice(summary.shipping)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-line pt-4">
                    <dt className="text-ivory">Total</dt>
                    <dd className="font-display text-2xl text-gold">
                      {summary ? formatPrice(summary.total) : "—"}
                    </dd>
                  </div>
                </dl>

                {error && (
                  <p className="mt-6 flex items-start gap-2 border border-danger/40 bg-danger/5 p-3.5 text-sm text-ivory/90">
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  size="lg"
                  disabled={busy || !scriptReady || !summary}
                  className="mt-7 w-full"
                >
                  <Lock className="size-4" />
                  {busy
                    ? "Opening payment…"
                    : summary
                      ? `Pay ${formatPrice(summary.total)}`
                      : "Loading…"}
                </Button>

                <p className="mt-5 text-center text-xs leading-relaxed text-slate/70">
                  Payment is handled by Razorpay. We never see your card details.
                </p>
              </div>
            </div>
          </div>
        </form>
      </Container>
    </>
  );
}
