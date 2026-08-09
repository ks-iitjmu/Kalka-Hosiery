import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProductCard } from "@/components/ui/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { CatalogToolbar } from "@/components/catalog/CatalogToolbar";
import { Pagination } from "@/components/catalog/Pagination";
import { parseCatalogQuery } from "@/lib/catalog";
import { getCatalog, getCategories } from "@/lib/queries";

export const metadata: Metadata = {
  title: "All Products",
  description: "Browse the full range.",
};

export default async function ProductsPage({
  searchParams,
}: PageProps<"/products">) {
  const params = await searchParams;

  const query = parseCatalogQuery({
    category: asString(params.category),
    q: asString(params.q),
    sort: asString(params.sort),
    page: asString(params.page),
  });

  const [{ products, total, totalPages }, categories] = await Promise.all([
    getCatalog(query),
    getCategories(),
  ]);

  const activeCategory = categories.find((c) => c.slug === query.category);

  return (
    <>
      <PageHeader
        eyebrow="The Collection"
        heading={activeCategory?.name ?? "All Products"}
        body={
          activeCategory?.description ??
          "Everything we make, in one place. Filter by collection or search by name."
        }
      />

      <Container size="wide" className="py-14 sm:py-20">
        <CatalogToolbar categories={categories} query={query} total={total} />

        {products.length === 0 ? (
          <EmptyState search={query.search} />
        ) : (
          <>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {products.map((product, index) => (
                <Reveal key={product._id} delay={(index % 3) * 0.06}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>

            <Pagination query={query} totalPages={totalPages} />
          </>
        )}
      </Container>
    </>
  );
}

function EmptyState({ search }: { search?: string }) {
  return (
    <div className="flex flex-col items-center border border-line bg-surface/30 px-6 py-24 text-center">
      <PackageSearch className="size-8 text-gold/50" strokeWidth={1.5} />
      <p className="mt-6 font-display text-2xl text-ivory">
        {search ? `Nothing matches “${search}”` : "Nothing here yet"}
      </p>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate">
        {search
          ? "Try a shorter word, or browse the full collection."
          : "This collection is empty for now. Please check back soon."}
      </p>
      <Link
        href="/products"
        className="link-underline mt-8 text-[11px] uppercase tracking-[0.22em] text-gold"
      >
        View all products
      </Link>
    </div>
  );
}

/** `searchParams` values can arrive as arrays; take the first. */
function asString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
