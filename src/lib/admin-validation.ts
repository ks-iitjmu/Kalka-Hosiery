import { z } from "zod";

/** Shapes for the admin forms. Parsed on the server before anything is saved. */

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug is too short")
  .max(120)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and hyphens only",
  );

export const imageSchema = z.object({
  url: z.url("Each image needs a valid URL"),
  publicId: z.string().optional(),
  alt: z.string().max(200).optional(),
});

export const variantSchema = z.object({
  label: z.string().trim().min(1, "Every variant needs a label").max(80),
  size: z.string().trim().max(40).optional(),
  color: z
    .object({
      name: z.string().trim().min(1).max(40),
      hex: z.string().trim().max(9).optional(),
    })
    .optional(),
  sku: z.string().trim().max(40).optional(),
  price: z.number().int("Price must be a whole number of rupees").min(0),
  mrp: z.number().int().min(0).optional(),
  stock: z.number().int("Stock must be a whole number").min(0),
});

export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a product name").max(160),
    slug,
    shortDescription: z.string().trim().max(200).optional(),
    description: z.string().trim().min(10, "Add a description").max(5000),
    category: z.string().min(1, "Choose a category"),
    images: z.array(imageSchema).max(10, "Ten images is the maximum"),
    variants: z
      .array(variantSchema)
      .min(1, "Add at least one variant")
      .max(60, "That's more than 60 variants — split it into separate products"),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
  })
  .refine(
    (product) =>
      product.variants.every((v) => !v.mrp || v.mrp >= v.price),
    { message: "MRP cannot be lower than the selling price", path: ["variants"] },
  );

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a category name").max(80),
  slug,
  description: z.string().trim().max(300).optional(),
  // Single tile image, entered by upload or pasted URL
  image: z.array(imageSchema).max(1),
});

export const settingsSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(200),
  establishedYear: z.number().int().min(1800).max(new Date().getFullYear()),
  city: z.string().trim().max(80),

  heroEyebrow: z.string().trim().max(120),
  heroHeading: z.string().trim().max(200),
  heroSubhead: z.string().trim().max(400),
  // Rotating hero images; more than one turns the hero into a slideshow
  heroImages: z.array(imageSchema).max(8, "Eight hero images is the maximum"),

  heritageHeading: z.string().trim().max(200),
  heritageBody: z.string().trim().max(4000),
  // Single photo, entered by upload or pasted URL
  heritageImage: z.array(imageSchema).max(1),
  heritageSignature: z.string().trim().max(120),

  aboutHeading: z.string().trim().max(200),
  aboutBody: z.string().trim().max(8000),
  aboutQuote: z.string().trim().max(600),
  aboutQuoteAuthor: z.string().trim().max(120),
  // The story told as chapters. A chapter needs words; the year label and the
  // photograph are both optional, so a plain written passage is still valid.
  aboutChapters: z
    .array(
      z.object({
        year: z.string().trim().max(60),
        title: z.string().trim().min(1, "Every chapter needs a title").max(160),
        body: z.string().trim().min(1, "Every chapter needs some text").max(4000),
        image: z.union([z.url(), z.literal("")]).optional(),
      }),
    )
    .max(12, "Twelve chapters is the maximum"),

  phone: z.string().trim().max(30),
  whatsapp: z.string().trim().max(30),
  email: z.union([z.email(), z.literal("")]),
  address: z.string().trim().max(300),
  hours: z.string().trim().max(200),
  mapEmbedUrl: z.union([z.url(), z.literal("")]),

  instagram: z.union([z.url(), z.literal("")]),
  facebook: z.union([z.url(), z.literal("")]),
  youtube: z.union([z.url(), z.literal("")]),

  shippingFlatRate: z.number().int().min(0).max(10000),
  freeShippingAbove: z.number().int().min(0).max(1000000),

  // Repeatable home-page sections. Rows arrive as JSON from RepeatableRows;
  // blank rows are dropped before validation, so an empty row left behind in
  // the editor doesn't render as an empty tile on the site.
  stats: z
    .array(
      z.object({
        value: z.string().trim().min(1).max(20),
        label: z.string().trim().min(1).max(60),
      }),
    )
    .max(8),
  features: z
    .array(
      z.object({
        icon: z.string().trim().max(30),
        title: z.string().trim().min(1).max(80),
        body: z.string().trim().min(1).max(300),
      }),
    )
    .max(8),
  testimonials: z
    .array(
      z.object({
        quote: z.string().trim().min(1).max(500),
        name: z.string().trim().min(1).max(80),
        city: z.string().trim().max(60).optional(),
      }),
    )
    .max(12),
});

/** Drops rows where every field is blank. */
export function dropEmptyRows(rows: Record<string, string>[]) {
  return rows.filter((row) =>
    Object.values(row).some((value) => String(value ?? "").trim() !== ""),
  );
}

/**
 * The variant editor and image manager submit JSON in a hidden field, so it
 * arrives as a string and has to be parsed before validation.
 */
export function parseJsonField<T>(value: FormDataEntryValue | null): T[] {
  if (typeof value !== "string" || value.trim() === "") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
