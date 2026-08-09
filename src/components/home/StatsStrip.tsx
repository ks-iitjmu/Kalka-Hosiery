import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import type { SettingsData } from "@/lib/queries";

export function StatsStrip({ settings }: { settings: SettingsData }) {
  if (settings.stats.length === 0) return null;

  return (
    <section className="border-y border-line bg-surface/25">
      <Container size="wide">
        <dl className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
          {settings.stats.map((stat, index) => (
            <Reveal
              key={stat.label}
              delay={index * 0.08}
              className="px-2 py-10 text-center sm:py-14"
            >
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="block font-display text-4xl text-gold sm:text-5xl">
                  {stat.value}
                </span>
                <span className="mt-3 block text-[11px] uppercase tracking-[0.22em] text-slate">
                  {stat.label}
                </span>
              </dd>
            </Reveal>
          ))}
        </dl>
      </Container>
    </section>
  );
}
