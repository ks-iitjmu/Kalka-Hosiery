import { Archive } from "lucide-react";
import { AdminHeader, EmptyRow, Pill, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getArchivedOrders, STATUS_LABEL, STATUS_TONE } from "@/lib/orders";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata = { title: "Archive" };

/**
 * Settled business: delivered orders, and cancelled ones with nothing
 * outstanding. Kept out of the working list so that stays short, but never
 * deleted — this is the permanent record.
 */
export default async function AdminArchivePage() {
  await requireAdmin();

  const orders = await getArchivedOrders();

  const delivered = orders.filter((order) => order.status === "delivered");
  const revenue = delivered.reduce((sum, order) => sum + order.total, 0);
  const refunded = orders.reduce(
    (sum, order) =>
      order.refund?.status === "processed"
        ? sum + (order.refund.amount ?? order.total)
        : sum,
    0,
  );

  return (
    <div>
      <AdminHeader
        title="Archive"
        description={
          orders.length === 0
            ? "Delivered orders, and cancelled ones that are fully settled, are filed here."
            : `${orders.length} settled · ${formatPrice(revenue)} delivered${refunded > 0 ? ` · ${formatPrice(refunded)} refunded` : ""}.`
        }
      />

      {orders.length === 0 ? (
        <div className="flex flex-col items-center border border-line bg-surface/40 px-6 py-20 text-center">
          <Archive className="size-8 text-gold/50" strokeWidth={1.5} />
          <p className="mt-6 text-lg font-medium text-ivory">
            Nothing archived yet
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate">
            An order files itself here once it&rsquo;s delivered, or once
            it&rsquo;s cancelled with the money returned. Nothing is ever
            deleted — this is the permanent record.
          </p>
        </div>
      ) : (
        <Table
          head={["Order", "Items", "Customer", "Total", "Outcome"]}
          minWidth="min-w-225"
        >
          {orders.length === 0 && <EmptyRow colSpan={5}>Nothing yet.</EmptyRow>}

          {orders.map((order) => (
            <tr key={order._id} className="align-top">
              <td className="whitespace-nowrap px-4 py-3">
                <span className="block font-medium text-ivory">
                  {order.orderNumber}
                </span>
                <span className="text-xs text-slate">
                  {formatDate(order.createdAt)}
                </span>
              </td>

              <td className="px-4 py-3">
                <ul className="space-y-1">
                  {order.items.map((item, index) => (
                    <li key={index} className="text-slate">
                      <span className="text-ivory">{item.name}</span>{" "}
                      <span className="text-xs">
                        {item.variantLabel} × {item.qty}
                      </span>
                    </li>
                  ))}
                </ul>
              </td>

              <td className="px-4 py-3 text-slate">
                <span className="block text-ivory">
                  {order.shippingAddress.name}
                </span>
                {order.shippingAddress.city}, {order.shippingAddress.state}
              </td>

              <td className="whitespace-nowrap px-4 py-3 text-ivory">
                {formatPrice(order.total)}
              </td>

              <td className="px-4 py-3">
                <Pill tone={STATUS_TONE[order.status]}>
                  {STATUS_LABEL[order.status]}
                </Pill>

                {order.status === "cancelled" && (
                  <p className="mt-2 text-xs text-slate">
                    {order.refund?.status === "processed" ? (
                      <>
                        {formatPrice(order.refund.amount ?? order.total)}{" "}
                        refunded
                        {order.refund.processedAt && (
                          <> {formatDate(order.refund.processedAt)}</>
                        )}
                        {order.refund.razorpayRefundId === "manual" && " (by hand)"}
                      </>
                    ) : (
                      "Never paid — nothing to refund"
                    )}
                    {order.cancelledBy && (
                      <span className="block">
                        Cancelled by {order.cancelledBy}
                      </span>
                    )}
                  </p>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
