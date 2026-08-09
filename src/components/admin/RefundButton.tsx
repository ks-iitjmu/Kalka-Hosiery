"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, IndianRupee } from "lucide-react";
import {
  markRefundedManuallyAction,
  refundOrderAction,
  type RefundState,
} from "@/app/actions/admin-refunds";
import { AdminButton } from "./ui";
import { formatPrice } from "@/lib/utils";

const initialState: RefundState = { status: "idle" };

/**
 * Issues a refund, behind a confirmation. The amount shown is display-only —
 * the server reads it from the order, so nothing here can change how much
 * actually leaves the shop's account.
 */
export function RefundButton({
  orderId,
  orderNumber,
  amount,
}: {
  orderId: string;
  orderNumber: string;
  amount: number;
}) {
  const [state, formAction] = useActionState(refundOrderAction, initialState);
  const [confirming, setConfirming] = useState(false);

  if (state.status === "success") {
    return (
      <p className="flex items-start gap-2 text-sm text-success">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        {state.message}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {confirming ? (
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="id" value={orderId} />
          <p className="text-sm text-ivory">
            Send {formatPrice(amount)} back for {orderNumber}?
          </p>
          <div className="flex flex-wrap gap-2">
            <SubmitRefund amount={amount} />
            <AdminButton
              type="button"
              variant="secondary"
              onClick={() => setConfirming(false)}
            >
              Not yet
            </AdminButton>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <AdminButton type="button" onClick={() => setConfirming(true)}>
            <IndianRupee className="size-4" />
            Refund {formatPrice(amount)}
          </AdminButton>

          {/* For money already returned by hand — keeps the queue honest
              without pretending the site moved it. */}
          <form action={markRefundedManuallyAction}>
            <input type="hidden" name="id" value={orderId} />
            <AdminButton type="submit" variant="secondary">
              Already refunded by hand
            </AdminButton>
          </form>
        </div>
      )}

      {state.status === "error" && (
        <p className="flex items-start gap-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      )}
    </div>
  );
}

function SubmitRefund({ amount }: { amount: number }) {
  const { pending } = useFormStatus();
  return (
    <AdminButton type="submit" disabled={pending}>
      {pending ? "Sending…" : `Yes, refund ${formatPrice(amount)}`}
    </AdminButton>
  );
}
