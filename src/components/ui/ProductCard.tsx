import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { inStock, mrpFrom, priceFrom, type ProductListItem } from "@/lib/types";

/**
 * The one product tile used on the home page, the catalog and search results.
 * Hairline border, image zoom and a gold name on hover — no shadows at rest.
 */
export function ProductCard({ product }: { product: ProductListItem }) {
  const image = product.images[0];
  const price = priceFrom(product);
  const mrp = mrpFrom(product);
  const available = inStock(product);
  const hasVariantRange = product.variants.length > 1;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block border border-line bg-surface/40 transition-colors duration-500 hover:border-gold/40"
    >
      <div className="relative aspect-4/5 overflow-hidden bg-surface">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt || product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-4xl text-line">
            {product.name.charAt(0)}
          </div>
        )}

        {!available && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/70">
            <span className="eyebrow text-ivory">Sold out</span>
          </div>
        )}
      </div>

      <div className="p-5 sm:p-6">
        <h3 className="font-display text-xl leading-snug text-ivory transition-colors duration-300 group-hover:text-gold">
          {product.name}
        </h3>

        {product.shortDescription && (
          <p className="mt-1.5 line-clamp-1 text-sm text-slate">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-4 flex items-baseline gap-2.5">
          {hasVariantRange && (
            <span className="text-[11px] uppercase tracking-[0.18em] text-slate">
              From
            </span>
          )}
          <span className="font-display text-lg text-gold">
            {formatPrice(price)}
          </span>
          {mrp && (
            <span className="text-sm text-slate line-through">
              {formatPrice(mrp)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
