"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { QuoteMark } from "@/components/ui/QuoteMark";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

type Testimonial = { quote: string; name: string; city?: string };

export function Testimonials({ testimonials }: { testimonials: Testimonial[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: "start" });
  const [selected, setSelected] = useState(0);

  const onSelect = useCallback(() => {
    if (emblaApi) setSelected(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    // Subscribe only. The carousel starts on slide 0, which `selected` already
    // is, so there's nothing to synchronise up front. `reInit` covers the
    // carousel being rebuilt on resize.
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  if (testimonials.length === 0) return null;

  return (
    <section className="py-28 sm:py-36">
      <Container size="wide">
        <SectionHeading
          eyebrow="In Their Words"
          heading="What our customers say"
          align="center"
        />

        <div className="mt-16">
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {testimonials.map((testimonial, index) => (
                <figure
                  key={index}
                  className="min-w-0 flex-[0_0_100%] px-2 md:flex-[0_0_50%] lg:px-4"
                >
                  <div className="flex h-full flex-col border border-line bg-surface/40 p-6 sm:p-10">
                    <blockquote className="font-display text-xl leading-relaxed text-ivory/90 italic sm:text-2xl">
                      <QuoteMark className="text-3xl sm:text-4xl">
                        &ldquo;
                      </QuoteMark>
                      {testimonial.quote}
                      <QuoteMark className="text-3xl sm:text-4xl">
                        &rdquo;
                      </QuoteMark>
                    </blockquote>
                    <figcaption className="mt-8 border-t border-line pt-6 text-[11px] uppercase tracking-[0.22em] text-slate">
                      {testimonial.name}
                      {testimonial.city && (
                        <span className="text-slate/60"> · {testimonial.city}</span>
                      )}
                    </figcaption>
                  </div>
                </figure>
              ))}
            </div>
          </div>

          <div className="mt-10 flex items-center justify-center gap-6">
            <CarouselButton
              label="Previous testimonial"
              onClick={() => emblaApi?.scrollPrev()}
            >
              <ChevronLeft className="size-4" />
            </CarouselButton>

            <div className="flex gap-2.5">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Go to testimonial ${index + 1}`}
                  aria-current={index === selected}
                  onClick={() => emblaApi?.scrollTo(index)}
                  className={cn(
                    "h-px w-8 transition-colors duration-300",
                    index === selected ? "bg-gold" : "bg-line hover:bg-slate",
                  )}
                />
              ))}
            </div>

            <CarouselButton
              label="Next testimonial"
              onClick={() => emblaApi?.scrollNext()}
            >
              <ChevronRight className="size-4" />
            </CarouselButton>
          </div>
        </div>
      </Container>
    </section>
  );
}

function CarouselButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-10 items-center justify-center border border-line text-slate transition-colors duration-300 hover:border-gold/50 hover:text-gold"
    >
      {children}
    </button>
  );
}
