"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { Enquiry } from "@/models/Enquiry";
import { SiteSettings } from "@/models/SiteSettings";
import { slugify } from "@/lib/utils";
import {
  categorySchema,
  dropEmptyRows,
  parseJsonField,
  settingsSchema,
} from "@/lib/admin-validation";
import type { AdminFormState } from "./admin-products";

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

// --- Categories -------------------------------------------------------------

export async function saveCategoryAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();

  const parsed = categorySchema.safeParse({
    name,
    slug: rawSlug ? slugify(rawSlug) : slugify(name),
    description: String(formData.get("description") ?? "").trim() || undefined,
    image: parseJsonField(formData.get("image")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the form.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  await connectDB();

  const clash = await Category.exists({
    slug: parsed.data.slug,
    ...(id ? { _id: { $ne: id } } : {}),
  });
  if (clash) {
    return {
      status: "error",
      message: "Another category already uses that web address.",
      errors: { slug: "Already in use" },
    };
  }

  const doc = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description,
    image: parsed.data.image[0]
      ? {
          url: parsed.data.image[0].url,
          publicId: parsed.data.image[0].publicId,
        }
      : undefined,
  };

  if (id) {
    // sortOrder is managed by the arrows in the list, not this form
    await Category.updateOne({ _id: id }, { $set: doc });
  } else {
    // New categories go to the end of the list
    const last = await Category.findOne({})
      .sort({ sortOrder: -1 })
      .select("sortOrder")
      .lean();

    await Category.create({ ...doc, sortOrder: (last?.sortOrder ?? 0) + 1 });
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/categories");

  return {
    status: "success",
    message: id ? "Category updated." : "Category created.",
  };
}

/**
 * Moves a category one place up or down the list.
 *
 * Swapping `sortOrder` with the neighbour means the shop owner never has to
 * think about the numbers — they just press an arrow. Ties are broken by name
 * in the queries, so equal values can't make the order jump about.
 */
export async function moveCategoryAction(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const direction = String(formData.get("direction") ?? "");

  if (!id || (direction !== "up" && direction !== "down")) return;

  await connectDB();

  const current = await Category.findById(id).select("sortOrder name");
  if (!current) return;

  // The nearest category on the chosen side
  const neighbour = await Category.findOne(
    direction === "up"
      ? { sortOrder: { $lt: current.sortOrder } }
      : { sortOrder: { $gt: current.sortOrder } },
  )
    .sort(direction === "up" ? { sortOrder: -1 } : { sortOrder: 1 })
    .select("sortOrder");

  // Already at the end of the list
  if (!neighbour) return;

  const currentOrder = current.sortOrder;
  current.sortOrder = neighbour.sortOrder;
  neighbour.sortOrder = currentOrder;

  await Promise.all([current.save(), neighbour.save()]);

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/categories");
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await connectDB();

  // Deleting a category that products still point at would leave those
  // products unreachable in the catalogue, so refuse rather than orphan them.
  if (await Product.exists({ category: id })) return;

  await Category.deleteOne({ _id: id });

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/categories");
}

// --- Enquiries --------------------------------------------------------------

export async function setEnquiryStatusAction(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!id || !["new", "read", "responded"].includes(status)) return;

  await connectDB();
  await Enquiry.updateOne({ _id: id }, { $set: { status } });

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
}

export async function deleteEnquiryAction(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await connectDB();
  await Enquiry.deleteOne({ _id: id });

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
}

// --- Site settings ----------------------------------------------------------

export async function saveSettingsAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const read = (key: string) => String(formData.get(key) ?? "").trim();
  const readNumber = (key: string) => Number(formData.get(key) ?? 0);

  const parsed = settingsSchema.safeParse({
    businessName: read("businessName"),
    tagline: read("tagline"),
    establishedYear: readNumber("establishedYear"),
    city: read("city"),

    heroEyebrow: read("heroEyebrow"),
    heroHeading: read("heroHeading"),
    heroSubhead: read("heroSubhead"),
    heroImages: parseJsonField(formData.get("heroImages")),

    heritageHeading: read("heritageHeading"),
    heritageBody: read("heritageBody"),
    heritageImage: parseJsonField(formData.get("heritageImage")),
    heritageSignature: read("heritageSignature"),

    aboutHeading: read("aboutHeading"),
    aboutBody: read("aboutBody"),
    aboutQuote: read("aboutQuote"),
    aboutQuoteAuthor: read("aboutQuoteAuthor"),
    aboutChapters: dropEmptyRows(parseJsonField(formData.get("aboutChapters"))),

    phone: read("phone"),
    whatsapp: read("whatsapp"),
    email: read("email"),
    address: read("address"),
    hours: read("hours"),
    mapEmbedUrl: read("mapEmbedUrl"),

    instagram: read("instagram"),
    facebook: read("facebook"),
    youtube: read("youtube"),

    shippingFlatRate: readNumber("shippingFlatRate"),
    freeShippingAbove: readNumber("freeShippingAbove"),

    stats: dropEmptyRows(parseJsonField(formData.get("stats"))),
    features: dropEmptyRows(parseJsonField(formData.get("features"))),
    testimonials: dropEmptyRows(parseJsonField(formData.get("testimonials"))),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  const values = parsed.data;

  await connectDB();

  // Flat form fields map back onto the nested settings document. Dotted paths
  // rather than whole nested objects, so a field the form doesn't carry is left
  // alone instead of being wiped by a replacing write.
  await SiteSettings.updateOne(
    {},
    {
      $set: {
        businessName: values.businessName,
        tagline: values.tagline,
        establishedYear: values.establishedYear,
        city: values.city,
        "hero.eyebrow": values.heroEyebrow,
        "hero.heading": values.heroHeading,
        "hero.subhead": values.heroSubhead,
        "hero.images": values.heroImages,
        // Clear the legacy single field so it can't shadow the array later
        "hero.image": "",
        "heritage.heading": values.heritageHeading,
        "heritage.body": values.heritageBody,
        "heritage.image": values.heritageImage[0]?.url ?? "",
        "heritage.signature": values.heritageSignature,
        "aboutPage.heading": values.aboutHeading,
        "aboutPage.body": values.aboutBody,
        "aboutPage.chapters": values.aboutChapters,
        "aboutPage.quote": values.aboutQuote,
        "aboutPage.quoteAuthor": values.aboutQuoteAuthor,
        "contact.phone": values.phone,
        "contact.whatsapp": values.whatsapp,
        "contact.email": values.email,
        "contact.address": values.address,
        "contact.hours": values.hours,
        "contact.mapEmbedUrl": values.mapEmbedUrl,
        "socials.instagram": values.instagram,
        "socials.facebook": values.facebook,
        "socials.youtube": values.youtube,
        shippingFlatRate: values.shippingFlatRate,
        freeShippingAbove: values.freeShippingAbove,
        stats: values.stats,
        features: values.features,
        testimonials: values.testimonials,
      },
    },
    { upsert: true },
  );

  // The storefront reads settings on nearly every page
  revalidatePath("/", "layout");

  return { status: "success", message: "Settings saved." };
}
