import { BadgeIndianRupee, User } from "lucide-react";
import { AdminHeader, Panel, Pill } from "@/components/admin/ui";
import { RefundButton } from "@/components/admin/RefundButton";
import { requireAdmin } from "@/lib/auth";
import { getRefundQueue } from "@/lib/orders";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Refunds" };

/**
 * Money owed back: every cancelled order that was paid for and hasn't been
 * refunded. Nothing leaves this list until the customer has their money.
 */
export default async function AdminRefundsPage() {
  await requireAdmin();

  const queue = await getRefundQueue();
  const owed = queue.reduce((sum, order) => sum + order.total, 0);

  return (
    <div>
      <AdminHeader
        title="Refunds due"
        description={
          queue.length === 0
            ? "Cancelled orders that were paid for appear here until the money is returned."
            : `${queue.length} customer${queue.length === 1 ? "" : "s"} waiting · ${formatPrice(owed)} to return.`
        }
      />

      {queue.length === 0 ? (
        <div className="flex flex-col items-center border border-line bg-surface/40 px-6 py-20 text-center">
          <BadgeIndianRupee className="size-8 text-gold/50" strokeWidth={1.5} />
          <p className="mt-6 text-lg font-medium text-ivory">
            Nobody is owed anything
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate">
            When a paid order is cancelled — by the customer or by you — it lands
            here so the money can be sent back. Once refunded it moves to the
            archive.
          </p>
        </div>
      ) : (
        <ul className="space-y-5">
          {queue.map((order) => (
            <li key={order._id}>
              <Panel>
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-medium text-ivory">
                        {order.orderNumber}
                      </span>
                      <Pill tone="red">Cancelled</Pill>
                      {order.cancelledBy === "customer" ? (
                        <Pill>
                          <span className="inline-flex items-center gap-1">
                            <User className="size-3" />
                            By customer
                          </span>
                        </Pill>
                      ) : (
                        <Pill>By you</Pill>
                      )}
                      {order.refund?.status === "failed" && (
                        <Pill tone="red">Last attempt failed</Pill>
                      )}
                      {order.refund?.status === "processing" && (
                        <Pill tone="gold">In progress</Pill>
                      )}
                    </div>

                    <p className="mt-2 text-sm text-slate">
                      Ordered {formatDate(order.createdAt)}
                      {order.cancelledAt && (
                        <> · cancelled {formatDate(order.cancelledAt)}</>
                      )}
                    </p>

                    {order.cancellationReason && (
                      <p className="mt-3 border-l-2 border-line pl-3 text-sm italic text-slate">
                        “{order.cancellationReason}”
                      </p>
                    )}

                    <ul className="mt-4 space-y-1 text-sm text-slate">
                      {order.items.map((item, index) => (
                        <li key={index}>
                          <span className="text-ivory">{item.name}</span>{" "}
                          {item.variantLabel} × {item.qty}
                        </li>
                      ))}
                    </ul>

                    <p className="mt-4 text-sm text-slate">
                      {order.shippingAddress.name} ·{" "}
                      <a
                        href={`tel:${order.shippingAddress.phone.replace(/\s/g, "")}`}
                        className="hover:text-gold"
                      >
                        {order.shippingAddress.phone}
                      </a>
                    </p>

                    {order.refund?.error && (
                      <p className="mt-4 border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
                        {order.refund.error}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 lg:w-72 lg:text-right">
                    <p className="text-xs uppercase tracking-wider text-slate">
                      Paid
                    </p>
                    <p className="mt-1 text-2xl font-light text-gold">
                      {formatPrice(order.total)}
                    </p>

                    <div className="mt-4 lg:flex lg:justify-end">
                      <RefundButton
                        orderId={order._id}
                        orderNumber={order.orderNumber}
                        amount={order.total}
                      />
                    </div>
                  </div>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 border border-line bg-surface/40 px-5 py-4 text-sm leading-relaxed text-slate">
        Refunds go back to however the customer paid and take 5–7 working days
        to appear. The amount is always the full total recorded on the order —
        it can&rsquo;t be edited here, so the sum returned always matches the sum
        taken.
      </p>
    </div>
  );
}
