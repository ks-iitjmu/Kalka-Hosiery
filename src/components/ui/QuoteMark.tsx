import { cn } from "@/lib/utils";

/**
 * An opening or closing quotation mark, set larger than the words and in gold.
 *
 * Always use these as a pair around the quoted text. An oversized mark on its
 * own line above a quote reads as a stray glyph, because nothing closes it.
 *
 * `leading-none` and the negative baseline shift keep the outsized glyph from
 * stretching the line it sits on, which would otherwise open a visible gap in
 * the first and last lines of the quote. Both marks are hidden from assistive
 * technology — `<blockquote>` already says this is a quotation, and the glyph
 * names read as noise.
 */
export function QuoteMark({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "align-[-0.15em] font-display leading-none text-gold/45",
        className,
      )}
    >
      {children}
    </span>
  );
}
