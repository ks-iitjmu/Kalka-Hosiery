import Link from "next/link";
import { Container } from "@/components/ui/Container";

export default function NotFound() {
  return (
    <Container size="narrow" className="flex min-h-screen flex-col items-center justify-center py-32 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="display-lg mt-6 text-ivory">This page isn&rsquo;t here</h1>
      <div className="rule-gold mx-auto mt-7" />
      <p className="mt-7 max-w-sm text-sm leading-relaxed text-slate">
        The page you were looking for has moved, or never existed. Try the
        collection instead.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center rounded-[2px] bg-gold px-7 text-xs font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-gold-light"
        >
          Back Home
        </Link>
        <Link
          href="/products"
          className="inline-flex h-11 items-center justify-center rounded-[2px] border border-gold/60 px-7 text-xs font-medium uppercase tracking-[0.18em] text-gold transition-colors hover:border-gold hover:bg-gold/10"
        >
          Shop All
        </Link>
      </div>
    </Container>
  );
}
