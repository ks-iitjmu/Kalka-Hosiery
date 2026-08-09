import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, Plus, Star } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { formatPrice, serialize } from "@/lib/utils";
import { toggleProductFlagAction } from "@/app/actions/admin-products";
import {
  AdminButton,
  AdminHeader,
  EmptyRow,
  Pill,
  Table,
} from "@/components/admin/ui";

type Row = {
  _id: string;
  name: string;
  slug: string;
  images: { url: string }[];
  variants: { price: number; stock: number }[];
  isActive: boolean;
  isFeatured: boolean;
  category?: { name: string };
};

export default async function AdminProductsPage() {
  await requireAdmin();
  await connectDB();

  // Referenced so Mongoose registers the model before `populate` runs
  void Category;

  const products = serialize(
    await Product.find({})
      .sort({ createdAt: -1 })
      .populate("category", "name")
      .lean(),
  ) as unknown as Row[];

  return (
    <div>
      <AdminHeader
        title="Products"
        description={`${products.length} ${products.length === 1 ? "product" : "products"} in the catalogue.`}
        action={
          <AdminButton href="/admin/products/new">
            <Plus className="size-4" />
            New product
          </AdminButton>
        }
      />

      <Table head={["Product", "Category", "Price", "Stock", "Status", ""]}>
        {products.length === 0 && (
          <EmptyRow colSpan={6}>
            No products yet.{" "}
            <Link href="/admin/products/new" className="text-gold">
              Add the first one
            </Link>
            .
          </EmptyRow>
        )}

        {products.map((product) => {
          const prices = product.variants.map((v) => v.price);
          const lowest = Math.min(...prices);
          const highest = Math.max(...prices);
          const totalStock = product.variants.reduce(
            (sum, v) => sum + v.stock,
            0,
          );

          return (
            <tr key={product._id} className="align-middle">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="relative size-11 shrink-0 overflow-hidden border border-line bg-ink">
                    {product.images[0] ? (
                      <Image
                        src={product.images[0].url}
                        alt=""
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-xs text-line">
                        —
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/admin/products/${product._id}`}
                      className="block truncate font-medium text-ivory hover:text-gold"
                    >
                      {product.name}
                    </Link>
                    <span className="text-xs text-slate">
                      {product.variants.length} variant
                      {product.variants.length === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
              </td>

              <td className="px-4 py-3 text-slate">
                {product.category?.name ?? "—"}
              </td>

              <td className="px-4 py-3 text-slate">
                {lowest === highest
                  ? formatPrice(lowest)
                  : `${formatPrice(lowest)} – ${formatPrice(highest)}`}
              </td>

              <td className="px-4 py-3">
                <span
                  className={
                    totalStock === 0
                      ? "text-danger"
                      : totalStock <= 10
                        ? "text-gold"
                        : "text-slate"
                  }
                >
                  {totalStock}
                </span>
              </td>

              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1.5">
                  {product.isActive ? (
                    <Pill tone="green">Live</Pill>
                  ) : (
                    <Pill>Hidden</Pill>
                  )}
                  {product.isFeatured && <Pill tone="gold">Featured</Pill>}
                </div>
              </td>

              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <FlagToggle
                    id={product._id}
                    field="isActive"
                    label={
                      product.isActive ? "Hide from shop" : "Show in shop"
                    }
                  >
                    {product.isActive ? (
                      <Eye className="size-4" />
                    ) : (
                      <EyeOff className="size-4" />
                    )}
                  </FlagToggle>

                  <FlagToggle
                    id={product._id}
                    field="isFeatured"
                    label={
                      product.isFeatured
                        ? "Remove from home page"
                        : "Feature on home page"
                    }
                  >
                    <Star
                      className={`size-4 ${product.isFeatured ? "fill-current" : ""}`}
                    />
                  </FlagToggle>

                  <Link
                    href={`/admin/products/${product._id}`}
                    className="ml-1 border border-line px-3 py-1.5 text-xs text-ivory transition-colors hover:border-gold/50 hover:text-gold"
                  >
                    Edit
                  </Link>
                </div>
              </td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}

/** Inline toggle — a one-field form, so no client component is needed. */
function FlagToggle({
  id,
  field,
  label,
  children,
}: {
  id: string;
  field: "isActive" | "isFeatured";
  label: string;
  children: React.ReactNode;
}) {
  return (
    <form action={toggleProductFlagAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <button
        type="submit"
        title={label}
        aria-label={label}
        className="flex size-8 items-center justify-center text-slate transition-colors hover:text-gold"
      >
        {children}
      </button>
    </form>
  );
}
