import type { MetadataRoute } from "next";
import { getAllProductSlugs, getCategories } from "@/lib/queries";
import { optional } from "@/lib/env";

/**
 * Generated from the database, so a product added in the admin panel appears
 * in the sitemap without a deploy.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = optional("NEXT_PUBLIC_SITE_URL", "http://localhost:3000").replace(
    /\/$/,
    "",
  );

  const [slugs, categories] = await Promise.all([
    getAllProductSlugs(),
    getCategories(),
  ]);

  const now = new Date();

  return [
    { url: base, lastModified: now, changeFrequency: "weekly", priority: 1 },
    {
      url: `${base}/products`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.6 },

    ...categories.map((category) => ({
      url: `${base}/products?category=${category.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),

    ...slugs.map((slug) => ({
      url: `${base}/products/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
