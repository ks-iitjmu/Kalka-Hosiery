import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/ui/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductGallery } from "@/components/product/ProductGallery";
import { AddToCart } from "@/components/product/AddToCart";
import {
  BreadcrumbJsonLd,
  ProductJsonLd,
} from "@/components/seo/StructuredData";
import {
  getProductBySlug,
  getRelatedProducts,
  getSiteSettings,
} from "@/lib/queries";

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) return { title: "Product not found" };

  return {
    title: product.name,
    description: product.shortDescription || product.description.slice(0, 155),
    openGraph: {
      title: product.name,
      description: product.shortDescription || product.description.slice(0, 155),
      images: product.images[0]?.url ? [product.images[0].url] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const [related, settings] = await Promise.all([
    getRelatedProducts(slug, product.category?.slug),
    getSiteSettings(),
  ]);

  return (
    <>
      <ProductJsonLd product={product} settings={settings} />
      <BreadcrumbJsonLd
        trail={[
          { name: "Home", path: "/" },
          { name: "Products", path: "/products" },
          ...(product.category
            ? [
                {
                  name: product.category.name,
                  path: `/products?category=${product.category.slug}`,
                },
              ]
            : []),
          { name: product.name, path: `/products/${product.slug}` },
        ]}
      />
      <Container size="wide" className="pt-28 sm:pt-36">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-slate">
            <Crumb href="/">Home</Crumb>
            <ChevronRight className="size-3 text-slate/50" />
            <Crumb href="/products">Products</Crumb>
            {product.category && (
              <>
                <ChevronRight className="size-3 text-slate/50" />
                <Crumb href={`/products?category=${product.category.slug}`}>
                  {product.category.name}
                </Crumb>
              </>
            )}
          </ol>
        </nav>
      </Container>

      <Container size="wide" className="py-10 sm:py-14">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={product.images} name={product.name} />

          <div className="lg:py-4">
            {product.category && (
              <p className="eyebrow">{product.category.name}</p>
            )}

            <h1 className="display-lg mt-5 text-balance text-ivory">
              {product.name}
            </h1>

            {product.shortDescription && (
              <p className="mt-5 text-lg leading-relaxed text-slate">
                {product.shortDescription}
              </p>
            )}

            <div className="rule-gold mt-8 mb-9" />

            <AddToCart product={product} />

            <div className="mt-12 border-t border-line pt-10">
              <h2 className="text-[11px] uppercase tracking-[0.22em] text-slate">
                Details
              </h2>
              <div className="mt-5 space-y-4">
                {product.description.split("\n\n").map((paragraph, index) => (
                  <p key={index} className="prose-measure">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>

      {related.length > 0 && (
        <section className="border-t border-line py-24 sm:py-32">
          <Container size="wide">
            <SectionHeading
              eyebrow="You May Also Like"
              heading={`More from ${product.category?.name ?? "the collection"}`}
            />

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {related.map((item, index) => (
                <Reveal key={item._id} delay={(index % 3) * 0.08}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}

function Crumb({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="transition-colors hover:text-gold">
        {children}
      </Link>
    </li>
  );
}
