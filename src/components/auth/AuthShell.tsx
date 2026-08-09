import Link from "next/link";
import { Container } from "@/components/ui/Container";

/** The framed, centred card every auth page sits in. */
export function AuthShell({
  eyebrow,
  heading,
  body,
  children,
  footer,
}: {
  eyebrow: string;
  heading: string;
  body?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Container size="narrow" className="py-32 sm:py-40">
      <div className="mx-auto max-w-md">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-lg mt-5 text-ivory">{heading}</h1>
        <div className="rule-gold mt-6" />
        {body && <p className="mt-6 text-sm leading-relaxed text-slate">{body}</p>}

        <div className="mt-10 border border-line bg-surface/40 p-7 sm:p-9">
          {children}
        </div>

        {footer && (
          <div className="mt-8 text-center text-sm text-slate">{footer}</div>
        )}
      </div>
    </Container>
  );
}

export function AuthLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className="link-underline text-gold">
      {children}
    </Link>
  );
}
