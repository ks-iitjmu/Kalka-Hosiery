import { Gem, HandCoins, Headphones, Phone, Scale, Sparkles, Truck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";
import type { SettingsData } from "@/lib/queries";

/**
 * Icons are stored in the database as short names so the shop owner can pick
 * one from a dropdown in the admin panel without touching code. Anything
 * unrecognised falls back to a neutral mark rather than crashing the page.
 */
const ICONS = {
  gem: Gem,
  scale: Scale,
  truck: Truck,
  phone: Phone,
  headphones: Headphones,
  coins: HandCoins,
  sparkles: Sparkles,
} as const;

export type FeatureIcon = keyof typeof ICONS;

export function Features({ settings }: { settings: SettingsData }) {
  if (settings.features.length === 0) return null;

  // Follow the count rather than always splitting into four, so three promises
  // fill the row instead of leaving a gap where a fourth would have been.
  const columns =
    settings.features.length % 4 === 0
      ? "lg:grid-cols-4"
      : settings.features.length % 3 === 0
        ? "lg:grid-cols-3"
        : "lg:grid-cols-2";

  return (
    <section className="border-y border-line bg-surface/30 py-28 sm:py-36">
      <Container size="wide">
        <SectionHeading
          eyebrow="Why Choose Us"
          heading="What you get, every time"
          align="center"
        />

        <div className={cn("mt-16 grid gap-10 sm:grid-cols-2 lg:gap-8", columns)}>
          {settings.features.map((feature, index) => {
            const Icon = ICONS[feature.icon as FeatureIcon] ?? Sparkles;

            return (
              <Reveal key={feature.title} delay={(index % 4) * 0.08}>
                <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
                  <span className="flex size-12 items-center justify-center border border-gold/35 text-gold">
                    <Icon className="size-5" strokeWidth={1.5} />
                  </span>
                  <h3 className="mt-6 font-display text-xl text-ivory">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate">
                    {feature.body}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
