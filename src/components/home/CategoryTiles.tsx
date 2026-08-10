import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CategoryListItem } from "@/lib/types";

export function CategoryTiles({
  categories,
}: {
  categories: CategoryListItem[];
}) {
  if (categories.length === 0) return null;

  return (
    <section className="border-t border-line py-28 sm:py-36">
      <Container size="wide">
        <SectionHeading eyebrow="Browse" heading="Where would you like to begin?" />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {categories.map((category, index) => (
            <Reveal key={category._id} delay={(index % 3) * 0.08}>
              <Link
                href={`/products?category=${category.slug}`}
                className="group relative block aspect-3/4 overflow-hidden border border-line"
              >
                {category.image?.url ? (
                  <Image
                    src={category.image.url}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 bg-surface" />
                )}

                <div className="absolute inset-0 bg-linear-to-t from-scrim via-scrim/45 to-transparent transition-opacity duration-500 group-hover:from-scrim/95" />

                <div className="absolute inset-x-0 bottom-0 p-7 sm:p-8">
                  <h3 className="flex items-center gap-2 font-display text-2xl text-on-scrim transition-colors duration-300 group-hover:text-gold-light sm:text-3xl">
                    {category.name}
                    <ArrowUpRight className="size-5 -translate-x-1 opacity-0 transition-all duration-400 group-hover:translate-x-0 group-hover:opacity-100" />
                  </h3>
                  {category.description && (
                    <p className="mt-2 text-sm text-on-scrim/70">
                      {category.description}
                    </p>
                  )}
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
