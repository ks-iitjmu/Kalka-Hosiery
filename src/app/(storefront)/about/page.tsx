import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { QuoteMark } from "@/components/ui/QuoteMark";
import { Reveal } from "@/components/ui/Reveal";
import { Features } from "@/components/home/Features";
import { StatsStrip } from "@/components/home/StatsStrip";
import { getSiteSettings, type SettingsData } from "@/lib/queries";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "Our Story",
    description:
      settings.aboutPage.body ||
      settings.heritage.body.split("\n\n")[0] ||
      `The story behind ${settings.businessName}.`,
  };
}

/** Blank lines separate paragraphs — the convention across every copy field. */
function paragraphs(text: string) {
  return text.split("\n\n").filter((block) => block.trim() !== "");
}

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const { aboutPage } = settings;

  return (
    <>
      <PageHeader
        eyebrow={`Since ${settings.establishedYear}`}
        heading={aboutPage.heading || "Our story"}
        body={aboutPage.body || settings.tagline}
      />

      {aboutPage.chapters.length > 0 ? (
        <Chapters chapters={aboutPage.chapters} />
      ) : (
        <SingleBlock settings={settings} />
      )}

      {aboutPage.quote && (
        <PullQuote quote={aboutPage.quote} author={aboutPage.quoteAuthor} />
      )}

      <StatsStrip settings={settings} />
      <Features settings={settings} />

      <Container size="wide" className="py-24 text-center sm:py-32">
        <Reveal>
          <h2 className="display-lg text-balance text-ivory">
            Wear a piece of the story.
          </h2>
          <div className="rule-gold mx-auto mt-7" />
          <div className="mt-11 flex flex-wrap justify-center gap-4">
            <ButtonLink href="/products" size="lg">
              Shop the Collection
              <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/contact" variant="outline" size="lg">
              Get in Touch
            </ButtonLink>
          </div>
        </Reveal>
      </Container>
    </>
  );
}

/**
 * The story as a sequence of chapters.
 *
 * Photographs alternate sides down the page, which gives the section a rhythm
 * without the shop owner having to arrange anything — they just add chapters in
 * order. A chapter with no photograph runs as a narrower centred column rather
 * than stretching across the full width, so the measure stays readable and the
 * page doesn't lurch between two very different text widths.
 */
function Chapters({
  chapters,
}: {
  chapters: SettingsData["aboutPage"]["chapters"];
}) {
  return (
    <Container size="wide" className="py-20 sm:py-28">
      <div className="space-y-24 sm:space-y-32">
        {chapters.map((chapter, index) => {
          const flip = index % 2 === 1;

          return (
            <article key={`${chapter.title}-${index}`}>
              {/* A short vertical hairline between chapters — the only thing
                  marking one off from the next, and enough to read as a
                  timeline without drawing an actual one. */}
              {index > 0 && (
                <div
                  aria-hidden
                  className="mx-auto mb-24 h-16 w-px bg-linear-to-b from-transparent via-gold/40 to-transparent sm:mb-32"
                />
              )}

              <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
                {chapter.image && (
                  <Reveal
                    className={cn("lg:col-span-5", flip && "lg:order-2")}
                  >
                    <figure className="relative aspect-4/5 overflow-hidden border border-line">
                      <Image
                        src={chapter.image}
                        alt=""
                        fill
                        sizes="(max-width: 1024px) 100vw, 40vw"
                        className="object-cover"
                        // The first chapter sits just under the page header and
                        // is usually the largest thing on screen, so it loads
                        // eagerly instead of waiting for the lazy observer.
                        priority={index === 0}
                      />
                      <div className="pointer-events-none absolute inset-4 border border-gold/25" />
                    </figure>
                  </Reveal>
                )}

                <div
                  className={cn(
                    chapter.image
                      ? "lg:col-span-7"
                      : "lg:col-span-8 lg:col-start-3",
                  )}
                >
                  <Reveal>
                    {chapter.year && <p className="eyebrow">{chapter.year}</p>}
                    <h2 className="display-lg mt-5 text-balance text-ivory">
                      {chapter.title}
                    </h2>
                    <div className="rule-gold mt-7" />
                  </Reveal>

                  <Reveal delay={0.1}>
                    <div className="mt-8 space-y-5">
                      {paragraphs(chapter.body).map((block, blockIndex) => (
                        <p key={blockIndex} className="prose-measure">
                          {block}
                        </p>
                      ))}
                    </div>
                  </Reveal>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </Container>
  );
}

/**
 * What the page looked like before chapters existed: the heritage photograph
 * beside one long passage. Kept for settings documents saved before the
 * chapter editor, so upgrading never blanks anybody's story.
 */
function SingleBlock({ settings }: { settings: SettingsData }) {
  const { heritage, aboutPage } = settings;
  const body = aboutPage.body || heritage.body;

  return (
    <Container size="wide" className="py-20 sm:py-28">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <div className="relative aspect-4/5 overflow-hidden border border-line">
            {heritage.image ? (
              <Image
                src={heritage.image}
                alt=""
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
                priority
              />
            ) : (
              <div className="absolute inset-0 bg-surface" />
            )}
            <div className="pointer-events-none absolute inset-4 border border-gold/25" />
          </div>
        </Reveal>

        <div className="lg:col-span-7">
          <Reveal>
            <h2 className="display-lg text-balance text-ivory">
              {heritage.heading}
            </h2>
            <div className="rule-gold mt-7" />
          </Reveal>

          <Reveal delay={0.16}>
            <div className="mt-8 space-y-5">
              {paragraphs(body).map((block, index) => (
                <p key={index} className="prose-measure">
                  {block}
                </p>
              ))}
            </div>
          </Reveal>

          {heritage.signature && (
            <Reveal delay={0.24}>
              <p className="mt-9 font-display text-xl italic text-gold/85">
                {heritage.signature}
              </p>
            </Reveal>
          )}
        </div>
      </div>
    </Container>
  );
}

function PullQuote({ quote, author }: { quote: string; author: string }) {
  return (
    <section className="border-y border-line bg-surface/30 py-24 sm:py-32">
      <Container>
        <Reveal className="mx-auto max-w-3xl text-center">
          {/* A matched pair, set inline so each mark hugs the words it opens
              and closes. An oversized mark floating on its own line above the
              quote left nothing to close it — it read as a stray glyph rather
              than punctuation. */}
          <blockquote className="font-display text-2xl leading-relaxed text-balance text-ivory italic sm:text-3xl">
            <QuoteMark className="text-4xl sm:text-5xl">&ldquo;</QuoteMark>
            {quote}
            <QuoteMark className="text-4xl sm:text-5xl">&rdquo;</QuoteMark>
          </blockquote>
          {author && <p className="eyebrow mt-9">{author}</p>}
        </Reveal>
      </Container>
    </section>
  );
}
