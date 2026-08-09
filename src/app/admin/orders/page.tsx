import { ShoppingCart } from "lucide-react";
import { setOrderStatusAction } from "@/app/actions/admin-orders";
import { AdminHeader, EmptyRow, Pill, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getActiveOrders, STATUS_LABEL, STATUS_TONE } from "@/lib/orders";
import { ORDER_STATUSES } from "@/models/Order";
import { formatDate, formatPrice } from "@/lib/utils";

export default async function AdminOrdersPage() {
  await requireAdmin();

  // Settled orders live in the archive, so this list stays workable
  const orders = await getActiveOrders();

  const paid = orders.filter((order) => order.paymentStatus === "paid");
  const revenue = paid.reduce((sum, order) => sum + order.total, 0);
  const awaiting = paid.filter(
    (order) => order.status === "confirmed" || order.status === "placed",
  ).length;

  return (
    <div>
      <AdminHeader
        title="Orders"
        description={
          orders.length === 0
            ? "Customer orders will appear here as they come in."
            : `${paid.length} paid · ${formatPrice(revenue)} total · ${awaiting} waiting to be packed.`
        }
      />

      {orders.length === 0 ? (
        <div className="flex flex-col items-center border border-line bg-surface/40 px-6 py-20 text-center">
          <ShoppingCart className="size-8 text-gold/50" strokeWidth={1.5} />
          <p className="mt-6 text-lg font-medium text-ivory">No orders yet</p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate">
            Checkout is live. As soon as a customer pays, their order shows up
            here with the items, delivery address and payment status.
          </p>
        </div>
      ) : (
        <Table
          head={["Order", "Items", "Deliver to", "Total", "Payment", "Status"]}
          minWidth="min-w-250"
        >
          {orders.length === 0 && <EmptyRow colSpan={6}>No orders.</EmptyRow>}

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
                {order.shippingAddress.line1}
                {order.shippingAddress.line2 && (
                  <>, {order.shippingAddress.line2}</>
                )}
                <br />
                {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                {order.shippingAddress.pincode}
                <br />
                <a
                  href={`tel:${order.shippingAddress.phone.replace(/\s/g, "")}`}
                  className="hover:text-gold"
                >
                  {order.shippingAddress.phone}
                </a>
              </td>

              <td className="whitespace-nowrap px-4 py-3">
                <span className="text-ivory">{formatPrice(order.total)}</span>
                {order.shipping > 0 && (
                  <span className="block text-xs text-slate">
                    incl. {formatPrice(order.shipping)} delivery
                  </span>
                )}
              </td>

              <td className="px-4 py-3">
                {order.paymentStatus === "paid" && (
                  <Pill tone="green">Paid</Pill>
                )}
                {order.paymentStatus === "pending" && <Pill>Pending</Pill>}
                {order.paymentStatus === "failed" && (
                  <Pill tone="red">Failed</Pill>
                )}
              </td>

              <td className="px-4 py-3">
                <Pill tone={STATUS_TONE[order.status]}>
                  {STATUS_LABEL[order.status]}
                </Pill>

                {/* Status changes are only meaningful once money has arrived */}
                {order.paymentStatus === "paid" && (
                  <form action={setOrderStatusAction} className="mt-2.5">
                    <input type="hidden" name="id" value={order._id} />
                    <select
                      name="status"
                      defaultValue={order.status}
                      className="w-full border border-line bg-ink/60 px-2 py-1.5 text-xs text-ivory focus:border-gold focus:outline-none"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status} className="bg-ink">
                          {STATUS_LABEL[status]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="mt-1.5 w-full border border-line px-2 py-1.5 text-xs text-ivory transition-colors hover:border-gold/50 hover:text-gold"
                    >
                      Update
                    </button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}

      <p className="mt-6 border border-line bg-surface/40 px-5 py-4 text-sm leading-relaxed text-slate">
        Cancelling a paid order returns its items to stock and sends it to{" "}
        <span className="text-gold">Refunds</span> so the money can go back.
        Marking one delivered files it in the <span className="text-gold">Archive</span>.
        Customers can cancel their own orders until you mark them packed.
      </p>
    </div>
  );
}
