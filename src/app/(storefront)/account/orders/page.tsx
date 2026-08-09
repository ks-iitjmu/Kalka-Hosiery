import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Package } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/auth";
import { getOrdersForUser, STATUS_LABEL } from "@/lib/orders";
import { cn, formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Your Orders" };

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/orders");

  const orders = await getOrdersForUser(user.id);

  return (
    <div>
      <h2 className="font-display text-2xl text-ivory sm:text-3xl">
        Your orders
      </h2>
      <div className="rule-gold mt-5 mb-7 sm:mb-9" />

      {orders.length === 0 ? (
        <div className="flex flex-col items-center border border-line bg-surface/30 px-4 py-14 text-center sm:px-6 sm:py-20">
          <Package className="size-8 text-gold/50" strokeWidth={1.5} />
          <p className="mt-6 font-display text-2xl text-ivory">No orders yet</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate">
            When you place an order it will appear here, with its status and a
            record of what you bought.
          </p>
          <ButtonLink href="/products" variant="outline" className="mt-8">
            Browse the Collection
          </ButtonLink>
        </div>
      ) : (
        <ul className="space-y-5">
          {orders.map((order) => (
            <li key={order._id}>
              <Link
                href={`/order/${order.orderNumber}`}
                className="block border border-line bg-surface/40 p-4 transition-colors hover:border-gold/40 sm:p-6"
              >
                {/* Order number and total stay on one line at every width — the
                    two things you scan a list of orders for. `min-w-0` lets the
                    left column shrink and truncate instead of pushing the total
                    off the card, which is what a flex child does by default. */}
                <div className="flex items-start justify-between gap-3 sm:gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg text-ivory sm:text-xl">
                      {order.orderNumber}
                    </p>
                    <p className="mt-1 text-xs text-slate sm:text-sm">
                      {formatDate(order.createdAt)} · {order.items.length}{" "}
                      {order.items.length === 1 ? "item" : "items"}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-display text-lg text-gold sm:text-xl">
                      {formatPrice(order.total)}
                    </p>
                    <p
                      className={cn(
                        "mt-1 text-[10px] uppercase tracking-[0.12em] sm:text-[11px] sm:tracking-[0.18em]",
                        order.paymentStatus === "paid"
                          ? "text-success"
                          : order.paymentStatus === "failed"
                            ? "text-danger"
                            : "text-slate",
                      )}
                    >
                      {order.paymentStatus === "paid"
                        ? STATUS_LABEL[order.status]
                        : order.paymentStatus === "failed"
                          ? "Payment failed"
                          : "Awaiting payment"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4 sm:mt-5 sm:gap-2.5 sm:pt-5">
                  {order.items.slice(0, 5).map((item, index) => (
                    <div
                      key={index}
                      className="relative size-12 overflow-hidden border border-line bg-ink sm:size-14"
                    >
                      {item.image && (
                        <Image
                          src={item.image}
                          alt=""
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                  ))}
                  {order.items.length > 5 && (
                    <div className="flex size-12 items-center justify-center border border-line text-xs text-slate sm:size-14">
                      +{order.items.length - 5}
                    </div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
