import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { HeroSlideshow } from "./HeroSlideshow";
import type { SettingsData } from "@/lib/queries";

/**
 * Editorial split hero: words on the left, one photograph on the right.
 *
 * Kept deliberately sparse — five elements on the left, one on the right, and a
 * plain ink background. Earlier versions layered a blurred copy of the hero
 * image behind everything plus film grain and a gold wash; together they turned
 * the backdrop muddy and made the same photograph appear twice. A flat dark
 * ground with a single soft glow reads calmer and lets the garment carry the
 * section.
 */
export function Hero({ settings }: { settings: SettingsData }) {
  const { hero } = settings;

  return (
    <section className="relative isolate overflow-hidden bg-ink pt-32 pb-24 sm:pt-40 sm:pb-28 lg:flex lg:min-h-screen lg:items-center lg:py-0">
      {/* One background layer: a dissolving windowpane check in the top-left,
          well away from the type. It fades in rather than appearing with the
          first paint, so the hero settles rather than arriving all at once. */}
      <div
        aria-hidden
        className="weave absolute inset-0 -z-10 animate-[fade-up_1.4s_0.2s_both] [--weave-x:14%] [--weave-y:18%]"
      />

      <Container size="wide" className="relative">
        <div className="grid items-center gap-16 lg:grid-cols-12 lg:gap-20">
          {/* ---------- Words ---------- */}
          <div className="lg:col-span-6">
            {hero.eyebrow && (
              <p className="eyebrow animate-[fade-up_0.9s_0.1s_both]">
                {hero.eyebrow}
              </p>
            )}

            <h1 className="display-xl mt-8 text-balance text-ivory animate-[fade-up_0.9s_0.25s_both]">
              {hero.heading}
            </h1>

            <div className="rule-gold mt-10 w-20 animate-[fade-up_0.9s_0.4s_both]" />

            {hero.subhead && (
              <p className="mt-10 max-w-md text-base leading-relaxed text-ivory/65 animate-[fade-up_0.9s_0.5s_both] sm:text-lg">
                {hero.subhead}
              </p>
            )}

            <div className="mt-12 flex flex-wrap items-center gap-4 animate-[fade-up_0.9s_0.65s_both]">
              <ButtonLink href="/products" size="lg">
                Shop Collection
                <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/about" variant="outline" size="lg">
                Our Story
              </ButtonLink>
            </div>
          </div>

          {/* ---------- Photograph ---------- */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-sm sm:max-w-md lg:mr-0 lg:ml-auto lg:max-w-lg">
              {/* A single offset gold line — the one flourish in the section.
                  The fade-up is on this wrapper rather than the frame itself:
                  the keyframe finishes on translateY(0), which would cancel the
                  offset below. Animating the parent lets the two transforms
                  compose instead of fighting. It trails the photograph slightly
                  so the frame reads as settling in behind it. */}
              <div
                aria-hidden
                className="absolute inset-0 animate-[fade-up_1s_0.5s_both]"
              >
                <div className="size-full translate-x-5 translate-y-5 border border-gold/30" />
              </div>

              <div className="relative aspect-4/5 overflow-hidden border border-line bg-surface animate-[fade-up_1s_0.35s_both]">
                {hero.images.length > 0 ? (
                  <HeroSlideshow
                    images={hero.images}
                    alt={settings.businessName}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-display text-6xl text-line">
                    {settings.businessName.charAt(0)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
