import { notFound } from "next/navigation";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";
import { deleteProductAction } from "@/app/actions/admin-products";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { serialize } from "@/lib/utils";

export default async function EditProductPage({
  params,
}: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;

  await connectDB();

  const [record, categories] = await Promise.all([
    Product.findById(id).lean().catch(() => null),
    Category.find({}).sort({ sortOrder: 1, name: 1 }).select("name").lean(),
  ]);

  if (!record) notFound();

  const product = serialize(record) as unknown as ProductFormValues & {
    _id: string;
    category: string;
  };

  return (
    <div>
      <AdminHeader
        title={product.name}
        description={
          <>
            Editing an existing product.{" "}
            <Link href={`/products/${product.slug}`} className="text-gold">
              View in shop →
            </Link>
          </>
        }
      />

      <ProductForm
        product={{ ...product, id: product._id, category: String(product.category) }}
        categories={serialize(categories) as unknown as { _id: string; name: string }[]}
      />

      <Panel title="Danger zone" className="mt-8 border-danger/30">
        <p className="text-sm text-slate">
          Deleting removes the product and its photos permanently. Orders that
          already include it keep their own copy of the details, so order
          history is not affected.
        </p>
        <form action={deleteProductAction} className="mt-4">
          <input type="hidden" name="id" value={product._id} />
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-[2px] border border-danger/40 px-4 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
          >
            <Trash2 className="size-4" />
            Delete this product
          </button>
        </form>
      </Panel>
    </div>
  );
}
