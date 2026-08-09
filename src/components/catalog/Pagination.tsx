import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { catalogHref, type CatalogQuery } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export function Pagination({
  query,
  totalPages,
}: {
  query: CatalogQuery;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav
      aria-label="Pagination"
      className="mt-16 flex items-center justify-center gap-2"
    >
      <PageArrow
        href={catalogHref({ ...query, page: query.page - 1 })}
        disabled={query.page <= 1}
        label="Previous page"
      >
        <ChevronLeft className="size-4" />
      </PageArrow>

      {pages.map((page) => (
        <Link
          key={page}
          href={catalogHref({ ...query, page })}
          aria-current={page === query.page ? "page" : undefined}
          className={cn(
            "flex size-11 items-center justify-center border text-sm transition-colors duration-300",
            page === query.page
              ? "border-gold bg-gold/10 text-gold"
              : "border-line text-slate hover:border-slate hover:text-ivory",
          )}
        >
          {page}
        </Link>
      ))}

      <PageArrow
        href={catalogHref({ ...query, page: query.page + 1 })}
        disabled={query.page >= totalPages}
        label="Next page"
      >
        <ChevronRight className="size-4" />
      </PageArrow>
    </nav>
  );
}

function PageArrow({
  href,
  disabled,
  label,
  children,
}: {
  href: string;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  const className =
    "flex size-11 items-center justify-center border border-line transition-colors duration-300";

  if (disabled) {
    return (
      <span aria-hidden className={cn(className, "text-slate/25")}>
        {children}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(className, "text-slate hover:border-slate hover:text-ivory")}
    >
      {children}
    </Link>
  );
}
