import Link from "next/link";
import {
  AlertTriangle,
  BadgeIndianRupee,
  MessageSquare,
  Package,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { Enquiry } from "@/models/Enquiry";
import { countRefundsDue } from "@/lib/orders";
import { formatPrice } from "@/lib/utils";

/** Low-stock threshold — anything at or below this needs restocking. */
const LOW_STOCK = 5;

export default async function AdminDashboard() {
  await requireAdmin();
  await connectDB();

  const [productCount, refundsDue, newEnquiries, lowStock] =
    await Promise.all([
      Product.countDocuments({ isActive: true }),
      countRefundsDue(),
      Enquiry.countDocuments({ status: "new" }),
      // Unwind so a single sold-out size surfaces even when the product as a
      // whole still has stock in other sizes.
      Product.aggregate<{
        name: string;
        slug: string;
        label: string;
        stock: number;
        price: number;
      }>([
        { $match: { isActive: true } },
        { $unwind: "$variants" },
        { $match: { "variants.stock": { $lte: LOW_STOCK } } },
        { $sort: { "variants.stock": 1 } },
        { $limit: 12 },
        {
          $project: {
            _id: 0,
            name: 1,
            slug: 1,
            label: "$variants.label",
            stock: "$variants.stock",
            price: "$variants.price",
          },
        },
      ]),
    ]);

  return (
    <div>
      <h1 className="text-2xl font-medium text-ivory">Dashboard</h1>
      <p className="mt-2 text-sm text-slate">
        Everything that needs your attention today.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active products"
          value={productCount}
          href="/admin/products"
          icon={<Package className="size-4" />}
        />
        <StatCard
          label="Refunds due"
          value={refundsDue}
          href="/admin/refunds"
          icon={<BadgeIndianRupee className="size-4" />}
          highlight={refundsDue > 0}
        />
        <StatCard
          label="New enquiries"
          value={newEnquiries}
          href="/admin/enquiries"
          icon={<MessageSquare className="size-4" />}
          highlight={newEnquiries > 0}
        />
        <StatCard
          label="Low stock"
          value={lowStock.length}
          href="#low-stock"
          icon={<AlertTriangle className="size-4" />}
          highlight={lowStock.length > 0}
        />
      </div>

      <section id="low-stock" className="mt-12">
        <h2 className="text-lg font-medium text-ivory">
          Running low ({LOW_STOCK} or fewer)
        </h2>

        {lowStock.length === 0 ? (
          <p className="mt-4 border border-line bg-surface/40 px-5 py-8 text-center text-sm text-slate">
            Nothing is running low. Every size is comfortably in stock.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-line">
            <table className="w-full min-w-125 text-sm">
              <thead className="bg-surface/60 text-left text-xs uppercase tracking-wider text-slate">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Variant</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 text-right font-medium">In stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {lowStock.map((item) => (
                  <tr key={`${item.slug}-${item.label}`}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-ivory hover:text-gold"
                      >
                        {item.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate">{item.label}</td>
                    <td className="px-4 py-3 text-slate">
                      {formatPrice(item.price)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={
                          item.stock === 0
                            ? "font-medium text-danger"
                            : "font-medium text-gold"
                        }
                      >
                        {item.stock === 0 ? "Sold out" : item.stock}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-12 border border-line bg-surface/40 px-5 py-4 text-sm leading-relaxed text-slate">
        Orders needing attention are under <span className="text-gold">Orders</span>;
        money owed back sits in <span className="text-gold">Refunds</span>; delivered
        and settled business is filed in <span className="text-gold">Archive</span>.
      </p>
    </div>
  );
}

function StatCard({
  label,
  value,
  href,
  icon,
  highlight,
}: {
  label: string;
  value: number;
  href: string;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className="block border border-line bg-surface/40 p-5 transition-colors hover:border-gold/40"
    >
      <div className="flex items-center gap-2 text-slate">
        {icon}
        <span className="text-xs uppercase tracking-wider">{label}</span>
      </div>
      <p
        className={`mt-3 text-3xl font-light ${highlight ? "text-gold" : "text-ivory"}`}
      >
        {value}
      </p>
    </Link>
  );
}
