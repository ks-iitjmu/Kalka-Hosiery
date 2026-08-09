"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin]", error);
  }, [error]);

  return (
    <div className="border border-danger/30 bg-surface/40 p-8">
      <h1 className="text-xl font-medium text-ivory">This page failed to load</h1>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate">
        {error.message || "An unexpected error occurred."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex h-10 items-center rounded-[2px] bg-gold px-4 text-sm font-medium text-ink transition-colors hover:bg-gold-light"
      >
        Try again
      </button>
      {error.digest && (
        <p className="mt-6 font-mono text-xs text-slate/50">
          Reference: {error.digest}
        </p>
      )}
    </div>
  );
}
