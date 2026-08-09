"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { cancelOwnOrderAction, type CancelState } from "@/app/actions/order-cancel";
import { Button } from "@/components/ui/Button";

const initialState: CancelState = { status: "idle" };

/**
 * Cancel control on a customer's own order.
 *
 * Deliberately two steps — a bare "Cancel order" button next to an order the
 * customer has been waiting for is far too easy to hit by accident.
 */
export function CancelOrder({
  orderNumber,
  paid,
}: {
  orderNumber: string;
  paid: boolean;
}) {
  const [state, formAction] = useActionState(cancelOwnOrderAction, initialState);
  const [confirming, setConfirming] = useState(false);

  if (state.status === "success") {
    return (
      <div className="flex items-start gap-3 border border-gold/40 bg-gold/5 p-5">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-gold" />
        <p className="text-sm leading-relaxed text-ivory/90">{state.message}</p>
      </div>
    );
  }

  if (!confirming) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="text-[11px] uppercase tracking-[0.22em] text-slate underline-offset-4 transition-colors hover:text-danger hover:underline"
        >
          Cancel this order
        </button>

        {state.status === "error" && (
          <p className="mt-3 flex items-start gap-2 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {state.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="border border-line bg-surface/40 p-6">
      <input type="hidden" name="orderNumber" value={orderNumber} />

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-display text-xl text-ivory">Cancel this order?</p>
          <p className="mt-2 text-sm leading-relaxed text-slate">
            {paid
              ? "We'll put the items back and return your money to however you paid. Refunds usually take 5–7 working days."
              : "The order will be called off. Nothing has been charged."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          aria-label="Keep the order"
          className="shrink-0 p-1 text-slate transition-colors hover:text-ivory"
        >
          <X className="size-4" />
        </button>
      </div>

      <label
        htmlFor="reason"
        className="mt-6 mb-2 block text-[11px] uppercase tracking-[0.22em] text-slate"
      >
        Reason (optional)
      </label>
      <input
        id="reason"
        name="reason"
        maxLength={300}
        placeholder="Ordered the wrong size…"
        className="w-full border border-line bg-ink/60 px-4 py-3 text-sm text-ivory placeholder:text-slate/50 focus:border-gold focus:outline-none"
      />
      <p className="mt-2 text-xs text-slate/70">
        It helps us improve — but you don&rsquo;t have to give one.
      </p>

      {state.status === "error" && (
        <p className="mt-4 flex items-start gap-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <ConfirmButton />
        <Button
          type="button"
          variant="ghost"
          onClick={() => setConfirming(false)}
        >
          Keep my order
        </Button>
      </div>
    </form>
  );
}

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="border border-danger/60 bg-transparent text-danger hover:bg-danger/10"
    >
      {pending ? "Cancelling…" : "Yes, cancel it"}
    </Button>
  );
}
