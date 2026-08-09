/**
 * Plain, serialisable shapes passed from Server Components into the UI.
 * Mongoose documents never cross that boundary — run them through
 * `serialize()` in `lib/utils` first.
 */

export type ProductListItem = {
  _id: string;
  name: string;
  slug: string;
  shortDescription?: string;
  images: { url: string; alt?: string }[];
  variants: {
    _id: string;
    label: string;
    size?: string;
    color?: { name: string; hex?: string };
    sku?: string;
    price: number;
    mrp?: number;
    stock: number;
  }[];
};

export type Variant = ProductListItem["variants"][number];

export type CategoryListItem = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: { url: string };
};

/** Lowest variant price — what a listing shows as "from ₹X". */
export function priceFrom(product: ProductListItem): number {
  return Math.min(...product.variants.map((v) => v.price));
}

/** Highest MRP among variants, used to show a struck-through "was" price. */
export function mrpFrom(product: ProductListItem): number | undefined {
  const cheapest = product.variants.reduce((a, b) =>
    a.price <= b.price ? a : b,
  );
  return cheapest.mrp && cheapest.mrp > cheapest.price ? cheapest.mrp : undefined;
}

export function inStock(product: ProductListItem): boolean {
  return product.variants.some((v) => v.stock > 0);
}
