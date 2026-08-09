"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { destroyImage } from "@/lib/cloudinary";
import { slugify } from "@/lib/utils";
import {
  parseJsonField,
  productSchema,
  type imageSchema,
  type variantSchema,
} from "@/lib/admin-validation";
import type { z } from "zod";

export type AdminFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string>;
};

type ImageInput = z.infer<typeof imageSchema>;
type VariantInput = z.infer<typeof variantSchema>;

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

/** Refresh every surface a product appears on. */
function revalidateProduct(slug?: string) {
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/products");
  if (slug) revalidatePath(`/products/${slug}`);
}

function readProductForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();

  return {
    name,
    // Empty slug field derives one from the name, so the owner never has to
    // think about URLs unless they want to.
    slug: rawSlug ? slugify(rawSlug) : slugify(name),
    shortDescription:
      String(formData.get("shortDescription") ?? "").trim() || undefined,
    description: String(formData.get("description") ?? "").trim(),
    category: String(formData.get("category") ?? ""),
    images: parseJsonField<ImageInput>(formData.get("images")),
    variants: parseJsonField<VariantInput>(formData.get("variants")),
    isActive: formData.get("isActive") === "on",
    isFeatured: formData.get("isFeatured") === "on",
  };
}

export async function createProductAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const parsed = productSchema.safeParse(readProductForm(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  await connectDB();

  if (await Product.exists({ slug: parsed.data.slug })) {
    return {
      status: "error",
      message: "A product with that web address already exists.",
      errors: { slug: "Already in use" },
    };
  }

  await Product.create(parsed.data);
  revalidateProduct(parsed.data.slug);
  redirect("/admin/products?created=1");
}

export async function updateProductAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return { status: "error", message: "Missing product id." };

  const parsed = productSchema.safeParse(readProductForm(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  await connectDB();

  // Another product already owns this slug
  const clash = await Product.exists({
    slug: parsed.data.slug,
    _id: { $ne: id },
  });
  if (clash) {
    return {
      status: "error",
      message: "Another product already uses that web address.",
      errors: { slug: "Already in use" },
    };
  }

  const existing = await Product.findById(id).select("slug images").lean();
  if (!existing) return { status: "error", message: "Product not found." };

  await Product.updateOne({ _id: id }, { $set: parsed.data });

  // Clean up Cloudinary images the owner removed in this edit
  const keptIds = new Set(
    parsed.data.images.map((image) => image.publicId).filter(Boolean),
  );
  for (const image of existing.images) {
    if (image.publicId && !keptIds.has(image.publicId)) {
      await destroyImage(image.publicId);
    }
  }

  revalidateProduct(parsed.data.slug);
  // The old URL still needs clearing when the slug changed
  if (existing.slug !== parsed.data.slug) revalidateProduct(existing.slug);

  return { status: "success", message: "Product saved." };
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await connectDB();
  const product = await Product.findById(id).select("slug images").lean();
  if (!product) return;

  await Product.deleteOne({ _id: id });

  for (const image of product.images) {
    if (image.publicId) await destroyImage(image.publicId);
  }

  revalidateProduct(product.slug);
  redirect("/admin/products?deleted=1");
}

/** Quick toggles from the product list, so no full edit is needed. */
export async function toggleProductFlagAction(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const field = String(formData.get("field") ?? "");

  if (!id || (field !== "isActive" && field !== "isFeatured")) return;

  await connectDB();
  const product = await Product.findById(id).select(`${field} slug`).lean();
  if (!product) return;

  await Product.updateOne({ _id: id }, [
    { $set: { [field]: { $not: `$${field}` } } },
  ]);

  revalidateProduct(product.slug);
}
