import "server-only";

import { connectDB } from "./db";
import { serialize } from "./utils";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { SiteSettings, type ISiteSettings } from "@/models/SiteSettings";
import type { CategoryListItem, ProductListItem } from "./types";
import { PAGE_SIZE, type CatalogQuery, type SortValue } from "./catalog";
import {
  SAMPLE_CATEGORIES,
  SAMPLE_PRODUCTS,
  SAMPLE_SETTINGS,
  sampleProductImages,
} from "./sample-content";

export type SettingsData = Omit<ISiteSettings, "_id" | "updatedAt">;

/** No connection string configured yet — the pre-Atlas state. */
const dbConfigured = Boolean(process.env.MONGODB_URI);

let warned = false;

/**
 * Serves sample content **only when no database is configured at all**, so the
 * site is viewable before an Atlas cluster exists.
 *
 * Deliberately not a try/catch: once MONGODB_URI is set, a failing query throws
 * and you get a real error. Silently serving placeholder products during an
 * outage would be far worse than an error page.
 */
async function withFallback<T>(
  read: () => Promise<T>,
  fallback: () => T,
): Promise<T> {
  if (!dbConfigured) {
    if (!warned) {
      warned = true;
      console.warn(
        "\n[queries] MONGODB_URI is not set — rendering sample content.\n" +
          "          Add it to .env.local and run `npm run seed` to use real data.\n",
      );
    }
    return fallback();
  }

  await connectDB();
  return read();
}

// --- Sample-content adapters ------------------------------------------------
// Give the placeholder data the same shape the UI gets from MongoDB, including
// stable synthetic ids so React keys and links behave normally.

function sampleAsProductList(): ProductListItem[] {
  return SAMPLE_PRODUCTS.map((product, index) => ({
    _id: `sample-${product.slug}`,
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription,
    images: sampleProductImages(index, product.name),
    variants: product.variants.map((variant, vIndex) => ({
      _id: `sample-${product.slug}-${vIndex}`,
      label: variant.label,
      size: variant.size,
      color: variant.color,
      price: variant.price,
      mrp: "mrp" in variant ? variant.mrp : undefined,
      stock: variant.stock,
    })),
  }));
}

function sampleAsCategoryList(): CategoryListItem[] {
  return SAMPLE_CATEGORIES.map((category) => ({
    _id: `sample-${category.slug}`,
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
  }));
}

// --- Public queries ---------------------------------------------------------

/**
 * Guarantees the shape the UI expects, whatever era the stored document is from.
 *
 * Two things happen here:
 *
 * - The legacy single `hero.image` is folded into the `hero.images` array, so
 *   settings saved before the slideshow existed still render. Everything
 *   downstream reads `images` only.
 * - Arrays added to the schema later are defaulted to `[]`. This matters because
 *   `.lean()` returns the raw stored document — Mongoose applies schema defaults
 *   when it hydrates a document, and lean queries skip hydration entirely. A
 *   settings document written before a field existed simply doesn't have it, and
 *   the page would crash reading `.length` off `undefined`.
 */
function normaliseSettings(settings: SettingsData): SettingsData {
  const aboutPage = {
    ...settings.aboutPage,
    heading: settings.aboutPage?.heading ?? "",
    body: settings.aboutPage?.body ?? "",
    chapters: settings.aboutPage?.chapters ?? [],
    quote: settings.aboutPage?.quote ?? "",
    quoteAuthor: settings.aboutPage?.quoteAuthor ?? "",
  };

  return {
    ...settings,
    aboutPage,
    hero: settings.hero.images?.length
      ? settings.hero
      : {
          ...settings.hero,
          images: settings.hero.image ? [{ url: settings.hero.image }] : [],
        },
  };
}

export async function getSiteSettings(): Promise<SettingsData> {
  return withFallback(
    async () => {
      const settings = await SiteSettings.findOne({}).lean();
      // An empty database is not an error — fall back to sample copy so the
      // page still renders, and the owner fills it in from /admin/settings.
      if (!settings) return normaliseSettings(SAMPLE_SETTINGS as SettingsData);
      return normaliseSettings(serialize(settings) as unknown as SettingsData);
    },
    () => normaliseSettings(SAMPLE_SETTINGS as SettingsData),
  );
}

/**
 * Products for the home page. Featured first; if the owner hasn't marked any,
 * fall back to the newest so the section is never empty.
 */
export async function getFeaturedProducts(limit = 6): Promise<ProductListItem[]> {
  return withFallback(
    async () => {
      const featured = await Product.find({ isActive: true, isFeatured: true })
        .sort({ createdAt: -1 })
        .limit(limit)
        .select("name slug shortDescription images variants")
        .lean();

      if (featured.length > 0) return serialize(featured) as unknown as ProductListItem[];

      const newest = await Product.find({ isActive: true })
        .sort({ createdAt: -1 })
        .limit(limit)
        .select("name slug shortDescription images variants")
        .lean();

      return serialize(newest) as unknown as ProductListItem[];
    },
    () => sampleAsProductList().slice(0, limit),
  );
}

export async function getCategories(limit?: number): Promise<CategoryListItem[]> {
  return withFallback(
    async () => {
      const query = Category.find({}).sort({ sortOrder: 1, name: 1 });
      if (limit) query.limit(limit);
      return serialize(await query.lean()) as unknown as CategoryListItem[];
    },
    () => (limit ? sampleAsCategoryList().slice(0, limit) : sampleAsCategoryList()),
  );
}

// --- Catalog ----------------------------------------------------------------

export type CatalogResult = {
  products: ProductListItem[];
  total: number;
  totalPages: number;
};

/** Mongo sort spec per UI sort option. `priceFrom` is computed in the pipeline. */
const SORT_SPECS: Record<SortValue, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  "price-asc": { priceFrom: 1 },
  "price-desc": { priceFrom: -1 },
  name: { name: 1 },
};

export async function getCatalog(query: CatalogQuery): Promise<CatalogResult> {
  return withFallback(
    async () => {
      const match: Record<string, unknown> = { isActive: true };

      if (query.category) {
        const category = await Category.findOne({ slug: query.category })
          .select("_id")
          .lean();
        // An unknown category slug should show nothing, not everything.
        if (!category) return { products: [], total: 0, totalPages: 0 };
        match.category = category._id;
      }

      if (query.search) {
        const pattern = new RegExp(escapeRegex(query.search), "i");
        match.$or = [{ name: pattern }, { shortDescription: pattern }];
      }

      // `priceFrom` has to be computed before sorting, so the listing runs as
      // an aggregation rather than a plain find().
      const [result] = await Product.aggregate<{
        products: ProductListItem[];
        totalRows: { total: number }[];
      }>([
        { $match: match },
        { $addFields: { priceFrom: { $min: "$variants.price" } } },
        { $sort: SORT_SPECS[query.sort] },
        {
          $facet: {
            products: [
              { $skip: (query.page - 1) * PAGE_SIZE },
              { $limit: PAGE_SIZE },
              {
                $project: {
                  name: 1,
                  slug: 1,
                  shortDescription: 1,
                  images: 1,
                  variants: 1,
                },
              },
            ],
            totalRows: [{ $count: "total" }],
          },
        },
      ]);

      const total = result?.totalRows[0]?.total ?? 0;

      return {
        products: serialize(result?.products ?? []),
        total,
        totalPages: Math.ceil(total / PAGE_SIZE),
      };
    },
    () => filterSampleCatalog(query),
  );
}

export type ProductDetail = ProductListItem & {
  description: string;
  category?: { name: string; slug: string };
};

export async function getProductBySlug(
  slug: string,
): Promise<ProductDetail | null> {
  return withFallback(
    async () => {
      const product = await Product.findOne({ slug, isActive: true })
        .populate<{ category: { name: string; slug: string } }>(
          "category",
          "name slug",
        )
        .lean();

      return product ? (serialize(product) as unknown as ProductDetail) : null;
    },
    () => {
      const index = SAMPLE_PRODUCTS.findIndex((p) => p.slug === slug);
      if (index === -1) return null;

      const sample = SAMPLE_PRODUCTS[index];
      const category = SAMPLE_CATEGORIES.find(
        (c) => c.slug === sample.categorySlug,
      );

      return {
        ...sampleAsProductList()[index],
        description: sample.description,
        category: category && { name: category.name, slug: category.slug },
      };
    },
  );
}

/** Other products in the same category, for the "you may also like" row. */
export async function getRelatedProducts(
  slug: string,
  categorySlug?: string,
  limit = 3,
): Promise<ProductListItem[]> {
  return withFallback(
    async () => {
      if (!categorySlug) return [];

      const category = await Category.findOne({ slug: categorySlug })
        .select("_id")
        .lean();
      if (!category) return [];

      const related = await Product.find({
        isActive: true,
        category: category._id,
        slug: { $ne: slug },
      })
        .sort({ createdAt: -1 })
        .limit(limit)
        .select("name slug shortDescription images variants")
        .lean();

      return serialize(related) as unknown as ProductListItem[];
    },
    () =>
      sampleAsProductList()
        .filter((product, index) => {
          const sample = SAMPLE_PRODUCTS[index];
          return product.slug !== slug && sample.categorySlug === categorySlug;
        })
        .slice(0, limit),
  );
}

/** Every active slug, for `generateStaticParams` and the sitemap. */
export async function getAllProductSlugs(): Promise<string[]> {
  return withFallback(
    async () => {
      const products = await Product.find({ isActive: true })
        .select("slug")
        .lean();
      return products.map((product) => product.slug);
    },
    () => SAMPLE_PRODUCTS.map((product) => product.slug),
  );
}

// --- Sample-mode catalog ----------------------------------------------------
// Mirrors the aggregation above in plain JS so the pre-database site behaves
// identically: same filters, same sorts, same pagination.

function filterSampleCatalog(query: CatalogQuery): CatalogResult {
  let products = sampleAsProductList();

  if (query.category) {
    products = products.filter(
      (_, index) => SAMPLE_PRODUCTS[index].categorySlug === query.category,
    );
  }

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    products = products.filter(
      (product) =>
        pattern.test(product.name) ||
        pattern.test(product.shortDescription ?? ""),
    );
  }

  const cheapest = (product: ProductListItem) =>
    Math.min(...product.variants.map((v) => v.price));

  const sorted = [...products];
  if (query.sort === "price-asc") sorted.sort((a, b) => cheapest(a) - cheapest(b));
  if (query.sort === "price-desc") sorted.sort((a, b) => cheapest(b) - cheapest(a));
  if (query.sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));

  const start = (query.page - 1) * PAGE_SIZE;

  return {
    products: sorted.slice(start, start + PAGE_SIZE),
    total: sorted.length,
    totalPages: Math.ceil(sorted.length / PAGE_SIZE),
  };
}

/** A search box is user input — never let it compile as a regex. */
function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
