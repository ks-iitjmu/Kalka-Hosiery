"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";

export default function StorefrontError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surfaced in the server logs / Vercel dashboard for diagnosis
    console.error("[storefront]", error);
  }, [error]);

  return (
    <Container size="narrow" className="py-40 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="display-lg mt-6 text-ivory">We hit a problem</h1>
      <div className="rule-gold mx-auto mt-7" />
      <p className="mt-7 text-sm leading-relaxed text-slate">
        This is our fault, not yours. Try again, and if it keeps happening
        please ring the shop — we can take your order over the phone.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center rounded-[2px] bg-gold px-7 text-xs font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-gold-light"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-[2px] border border-gold/60 px-7 text-xs font-medium uppercase tracking-[0.18em] text-gold transition-colors hover:bg-gold/10"
        >
          Back home
        </Link>
      </div>
      {error.digest && (
        <p className="mt-8 font-mono text-xs text-slate/50">
          Reference: {error.digest}
        </p>
      )}
    </Container>
  );
}
