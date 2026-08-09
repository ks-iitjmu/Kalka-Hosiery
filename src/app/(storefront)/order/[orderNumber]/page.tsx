import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { CancelOrder } from "@/components/account/CancelOrder";
import { getCurrentUser } from "@/lib/auth";
import { customerCanCancel, getOrderForUser, STATUS_LABEL } from "@/lib/orders";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Your Order",
  robots: { index: false, follow: false },
};

export default async function OrderPage({
  params,
}: PageProps<"/order/[orderNumber]">) {
  const { orderNumber } = await params;

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/order/${orderNumber}`);

  // Scoped by userId — customer A asking for customer B's order number gets a
  // 404, identical to an order number that doesn't exist.
  const order = await getOrderForUser(orderNumber, user.id);
  if (!order) notFound();

  const paid = order.paymentStatus === "paid";
  const failed = order.paymentStatus === "failed";

  return (
    <Container size="default" className="py-32 sm:py-40">
      <div className="flex flex-col items-center text-center">
        {paid ? (
          <CheckCircle2 className="size-10 text-gold" strokeWidth={1.5} />
        ) : failed ? (
          <XCircle className="size-10 text-danger" strokeWidth={1.5} />
        ) : (
          <Clock className="size-10 text-slate" strokeWidth={1.5} />
        )}

        <h1 className="display-lg mt-8 text-ivory">
          {paid
            ? "Thank you — your order is confirmed"
            : failed
              ? "That payment didn't go through"
              : "Waiting for payment confirmation"}
        </h1>

        <div className="rule-gold mx-auto mt-7" />

        <p className="mt-7 max-w-lg text-sm leading-relaxed text-slate">
          {paid
            ? "We've emailed you a copy. Orders are usually dispatched within two working days."
            : failed
              ? "No money has been taken. You can try again from your cart — nothing was lost."
              : "If you completed the payment, this will update within a minute. There's no need to pay again."}
        </p>

        <p className="mt-8 text-[11px] uppercase tracking-[0.22em] text-slate">
          Order {order.orderNumber} · {formatDate(order.createdAt)} ·{" "}
          <span className="text-gold">{STATUS_LABEL[order.status]}</span>
        </p>
      </div>

      <div className="mt-14 border border-line bg-surface/40 p-7 sm:p-9">
        <ul className="divide-y divide-line">
          {order.items.map((item, index) => (
            <li key={index} className="flex gap-5 py-5 first:pt-0 last:pb-0">
              <div className="relative size-20 shrink-0 overflow-hidden border border-line bg-ink">
                {item.image && (
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg text-ivory">{item.name}</p>
                <p className="mt-1 text-sm text-slate">
                  {item.variantLabel} × {item.qty}
                </p>
              </div>
              <p className="whitespace-nowrap text-ivory/90">
                {formatPrice(item.price * item.qty)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-7 space-y-3.5 border-t border-line pt-6 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate">Subtotal</dt>
            <dd className="text-ivory/90">{formatPrice(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate">Delivery</dt>
            <dd className="text-ivory/90">
              {order.shipping === 0 ? "Free" : formatPrice(order.shipping)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-4">
            <dt className="text-ivory">{paid ? "Total paid" : "Total"}</dt>
            <dd className="font-display text-2xl text-gold">
              {formatPrice(order.total)}
            </dd>
          </div>
        </dl>

        <div className="mt-8 border-t border-line pt-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-slate">
            Delivering to
          </p>
          <address className="mt-3 text-sm not-italic leading-relaxed text-ivory/85">
            {order.shippingAddress.name}
            <br />
            {order.shippingAddress.line1}
            {order.shippingAddress.line2 && (
              <>
                <br />
                {order.shippingAddress.line2}
              </>
            )}
            <br />
            {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
            {order.shippingAddress.pincode}
            <br />
            {order.shippingAddress.phone}
          </address>
        </div>
      </div>

      {/* Refund progress, once an order has been called off */}
      {order.status === "cancelled" && order.paymentStatus === "paid" && (
        <div className="mt-8 border border-line bg-surface/40 p-6 text-sm leading-relaxed text-slate">
          {order.refund?.status === "processed" ? (
            <>
              <span className="text-success">
                {formatPrice(order.refund.amount ?? order.total)} refunded
              </span>
              {order.refund.processedAt && (
                <> on {formatDate(order.refund.processedAt)}</>
              )}
              . It goes back to however you paid and can take 5–7 working days to
              appear.
            </>
          ) : (
            <>
              This order is cancelled. We&rsquo;re returning{" "}
              <span className="text-gold">{formatPrice(order.total)}</span> to
              however you paid — refunds usually take 5–7 working days.
            </>
          )}
        </div>
      )}

      {customerCanCancel(order) && (
        <div className="mt-8">
          <CancelOrder orderNumber={order.orderNumber} paid={paid} />
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <ButtonLink href="/account/orders" variant="outline">
          All your orders
        </ButtonLink>
        <ButtonLink href="/products">Continue shopping</ButtonLink>
      </div>
    </Container>
  );
}
