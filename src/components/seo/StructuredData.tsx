import { optional } from "@/lib/env";
import type { ProductDetail, SettingsData } from "@/lib/queries";

/**
 * JSON-LD for search engines. Product markup is what produces the price and
 * availability shown under a Google result, which matters a great deal for a
 * shop.
 *
 * `dangerouslySetInnerHTML` is the standard way to emit JSON-LD; the content is
 * `JSON.stringify`d, so it cannot break out of the script tag.
 */

function Script({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function ProductJsonLd({
  product,
  settings,
}: {
  product: ProductDetail;
  settings: SettingsData;
}) {
  const base = optional("NEXT_PUBLIC_SITE_URL", "http://localhost:3000").replace(
    /\/$/,
    "",
  );

  const inStock = product.variants.some((variant) => variant.stock > 0);
  const prices = product.variants.map((variant) => variant.price);

  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.shortDescription || product.description.slice(0, 300),
        image: product.images.map((image) => image.url),
        sku: product.variants[0]?.sku,
        brand: { "@type": "Brand", name: settings.businessName },
        category: product.category?.name,
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: product.variants.length,
          availability: inStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          url: `${base}/products/${product.slug}`,
        },
      }}
    />
  );
}

export function BreadcrumbJsonLd({
  trail,
}: {
  trail: { name: string; path: string }[];
}) {
  const base = optional("NEXT_PUBLIC_SITE_URL", "http://localhost:3000").replace(
    /\/$/,
    "",
  );

  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: trail.map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.name,
          item: `${base}${crumb.path}`,
        })),
      }}
    />
  );
}

/**
 * Tells Google this is a physical shop with a real address and phone — the
 * thing that puts a business in local search and on Maps.
 */
export function LocalBusinessJsonLd({ settings }: { settings: SettingsData }) {
  const base = optional("NEXT_PUBLIC_SITE_URL", "http://localhost:3000").replace(
    /\/$/,
    "",
  );

  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "ClothingStore",
        name: settings.businessName,
        description: settings.tagline,
        url: base,
        image: settings.hero.images[0]?.url || undefined,
        telephone: settings.contact.phone || undefined,
        email: settings.contact.email || undefined,
        foundingDate: settings.establishedYear
          ? String(settings.establishedYear)
          : undefined,
        address: settings.contact.address
          ? {
              "@type": "PostalAddress",
              streetAddress: settings.contact.address,
              addressLocality: settings.city || undefined,
              addressCountry: "IN",
            }
          : undefined,
        openingHours: settings.contact.hours || undefined,
        sameAs: [
          settings.socials.instagram,
          settings.socials.facebook,
          settings.socials.youtube,
        ].filter(Boolean),
      }}
    />
  );
}
