/**
 * Catalog query options, shared by the page, the toolbar and the URL.
 * Kept free of server imports so client components can use the types.
 */

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export const PAGE_SIZE = 12;

export type CatalogQuery = {
  category?: string;
  search?: string;
  sort: SortValue;
  page: number;
};

export function isSortValue(value: unknown): value is SortValue {
  return SORT_OPTIONS.some((option) => option.value === value);
}

/** Normalise raw `searchParams` into a trustworthy query object. */
export function parseCatalogQuery(params: {
  category?: string;
  q?: string;
  sort?: string;
  page?: string;
}): CatalogQuery {
  const page = Number.parseInt(params.page ?? "1", 10);

  return {
    category: params.category?.trim() || undefined,
    search: params.q?.trim() || undefined,
    sort: isSortValue(params.sort) ? params.sort : "newest",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Build a `/products?…` href, dropping defaults so URLs stay clean. */
export function catalogHref(query: Partial<CatalogQuery>): string {
  const params = new URLSearchParams();
  if (query.category) params.set("category", query.category);
  if (query.search) params.set("q", query.search);
  if (query.sort && query.sort !== "newest") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));

  const qs = params.toString();
  return qs ? `/products?${qs}` : "/products";
}
