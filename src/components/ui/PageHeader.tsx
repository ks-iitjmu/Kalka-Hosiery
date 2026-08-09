import { Container } from "./Container";

/**
 * Standard top-of-page block for every non-home page. Padded to clear the
 * fixed header, which the home page's full-bleed hero handles itself.
 */
export function PageHeader({
  eyebrow,
  heading,
  body,
}: {
  eyebrow?: string;
  heading: string;
  body?: string;
}) {
  return (
    <div className="border-b border-line bg-surface/25 pt-32 pb-14 sm:pt-40 sm:pb-20">
      <Container size="wide">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="display-lg mt-5 text-balance text-ivory">{heading}</h1>
        <div className="rule-gold mt-7" />
        {body && <p className="prose-measure mt-7">{body}</p>}
      </Container>
    </div>
  );
}
