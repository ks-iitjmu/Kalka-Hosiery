"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { catalogHref, SORT_OPTIONS, type CatalogQuery } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { CategoryListItem } from "@/lib/types";

/**
 * Filters live in the URL, not in component state, so a filtered view can be
 * shared, bookmarked and reached with the back button.
 */
export function CatalogToolbar({
  categories,
  query,
  total,
}: {
  categories: CategoryListItem[];
  query: CatalogQuery;
  total: number;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(query.search ?? "");
  const isFirstRender = useRef(true);

  // Keep the box in step when the user navigates back or clears the filter.
  // Done during render rather than in an effect so the input never briefly
  // shows the stale term.
  const [lastSearch, setLastSearch] = useState(query.search ?? "");
  if (lastSearch !== (query.search ?? "")) {
    setLastSearch(query.search ?? "");
    setSearch(query.search ?? "");
  }

  // Debounced search: typing shouldn't fire a request per keystroke
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const next = search.trim();
      if (next === (query.search ?? "")) return;
      // Any new search resets to page 1 — page 4 of the old results is meaningless
      router.push(catalogHref({ ...query, search: next, page: 1 }));
    }, 350);

    return () => clearTimeout(timer);
  }, [search, query, router]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products…"
            aria-label="Search products"
            className="w-full border border-line bg-surface/40 py-3.5 pl-11 pr-10 text-sm text-ivory placeholder:text-slate/60 transition-colors focus:border-gold focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate transition-colors hover:text-gold"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden text-xs text-slate sm:inline">
            {total} {total === 1 ? "product" : "products"}
          </span>
          <label htmlFor="sort" className="sr-only">
            Sort products
          </label>
          <select
            id="sort"
            value={query.sort}
            onChange={(event) =>
              router.push(
                catalogHref({
                  ...query,
                  sort: event.target.value as CatalogQuery["sort"],
                  page: 1,
                }),
              )
            }
            className="border border-line bg-surface/40 px-4 py-3.5 text-sm text-ivory transition-colors focus:border-gold focus:outline-none"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-ink">
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Categories are links, not buttons — crawlable and middle-clickable */}
      <div className="flex flex-wrap gap-2.5 border-t border-line pt-7">
        <CategoryChip
          href={catalogHref({ ...query, category: undefined, page: 1 })}
          active={!query.category}
        >
          All
        </CategoryChip>

        {categories.map((category) => (
          <CategoryChip
            key={category._id}
            href={catalogHref({ ...query, category: category.slug, page: 1 })}
            active={query.category === category.slug}
          >
            {category.name}
          </CategoryChip>
        ))}
      </div>
    </div>
  );
}

function CategoryChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "border px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] transition-all duration-300",
        active
          ? "border-gold bg-gold/10 text-gold"
          : "border-line text-slate hover:border-slate hover:text-ivory",
      )}
    >
      {children}
    </Link>
  );
}
