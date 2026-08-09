import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import type { SettingsData } from "@/lib/queries";

export function Heritage({ settings }: { settings: SettingsData }) {
  const { heritage } = settings;
  if (!heritage.heading && !heritage.body) return null;

  // Deliberately asymmetric — the image takes 5 columns and the text 6, with a
  // gap between, so the section never reads as two equal boxes.
  return (
    <section className="border-t border-line py-28 sm:py-36">
      <Container size="wide">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <div className="relative aspect-4/5 overflow-hidden border border-line">
              {heritage.image ? (
                <Image
                  src={heritage.image}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-surface" />
              )}
              {/* Hairline inset frame — a small piece of restraint that reads expensive */}
              <div className="pointer-events-none absolute inset-4 border border-gold/25" />
            </div>
          </Reveal>

          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal>
              <span className="eyebrow">Our Story</span>
            </Reveal>

            <Reveal delay={0.08}>
              <h2 className="display-lg mt-5 text-balance text-ivory">
                {heritage.heading}
              </h2>
            </Reveal>

            <Reveal delay={0.16}>
              <div className="rule-gold mt-7" />
            </Reveal>

            <Reveal delay={0.24}>
              <div className="mt-7 space-y-5">
                {heritage.body.split("\n\n").map((paragraph, index) => (
                  <p key={index} className="prose-measure">
                    {paragraph}
                  </p>
                ))}
              </div>
            </Reveal>

            {heritage.signature && (
              <Reveal delay={0.3}>
                <p className="mt-8 font-display text-xl italic text-gold/85">
                  {heritage.signature}
                </p>
              </Reveal>
            )}

            <Reveal delay={0.36}>
              <Link
                href="/about"
                className="link-underline mt-9 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-gold"
              >
                Read our story
                <ArrowRight className="size-4" />
              </Link>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
