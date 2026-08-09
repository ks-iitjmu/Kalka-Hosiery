import { AdminHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { serialize } from "@/lib/utils";

export default async function NewProductPage() {
  await requireAdmin();
  await connectDB();

  const categories = serialize(
    await Category.find({}).sort({ sortOrder: 1, name: 1 }).select("name").lean(),
  ) as unknown as { _id: string; name: string }[];

  return (
    <div>
      <AdminHeader
        title="New product"
        description="Add a style to the catalogue. It stays hidden until you tick 'Visible in the shop'."
      />
      <ProductForm categories={categories} />
    </div>
  );
}
