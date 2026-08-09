import { AdminHeader } from "@/components/admin/ui";
import {
  CategoryManager,
  type AdminCategory,
} from "@/components/admin/CategoryManager";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serialize } from "@/lib/utils";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  await connectDB();

  const categories = await Category.find({})
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  // One grouped count rather than a query per category
  const counts = await Product.aggregate<{ _id: string; count: number }>([
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  const countBySlug = new Map(
    counts.map((entry) => [String(entry._id), entry.count]),
  );

  const rows = serialize(categories).map((category) => ({
    ...category,
    productCount: countBySlug.get(String(category._id)) ?? 0,
  })) as unknown as AdminCategory[];

  return (
    <div>
      <AdminHeader
        title="Categories"
        description="Groups that organise the shop. Use the arrows to reorder them — the order here is the order customers see, and the top three become the tiles on the home page."
      />
      <CategoryManager categories={rows} />
    </div>
  );
}
