import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/ui/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ProductListItem } from "@/lib/types";

export function FeaturedProducts({ products }: { products: ProductListItem[] }) {
  if (products.length === 0) return null;

  return (
    <section className="py-28 sm:py-36">
      <Container size="wide">
        <SectionHeading
          eyebrow="Curated Selection"
          heading="A few of our favourites"
          body="A small selection from the shelves. The full range is a click away."
          align="center"
        />

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {products.map((product, index) => (
            <Reveal key={product._id} delay={(index % 3) * 0.08}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1} className="mt-16 flex justify-center">
          <ButtonLink href="/products" variant="outline" size="lg">
            View All Products
            <ArrowRight className="size-4" />
          </ButtonLink>
        </Reveal>
      </Container>
    </section>
  );
}
