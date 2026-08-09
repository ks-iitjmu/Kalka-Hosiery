import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

/**
 * Eyebrow → display heading → gold rule. Used at the top of every section so
 * the page has one consistent typographic entry point.
 */
export function SectionHeading({
  eyebrow,
  heading,
  body,
  align = "left",
  className,
}: {
  eyebrow?: string;
  heading: string;
  body?: string;
  align?: "left" | "center";
  className?: string;
}) {
  const centered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col",
        centered && "items-center text-center",
        className,
      )}
    >
      {eyebrow && (
        <Reveal>
          <span className="eyebrow">{eyebrow}</span>
        </Reveal>
      )}

      <Reveal delay={0.08}>
        <h2 className="display-lg mt-5 text-ivory text-balance">{heading}</h2>
      </Reveal>

      <Reveal delay={0.16}>
        <div className={cn("rule-gold mt-7", centered && "mx-auto")} />
      </Reveal>

      {body && (
        <Reveal delay={0.24}>
          <p className={cn("prose-measure mt-7", centered && "mx-auto")}>
            {body}
          </p>
        </Reveal>
      )}
    </div>
  );
}
