"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The one form input used across auth, checkout and the admin panel — so every
 * form in the site validates, errors and focuses the same way.
 */
export function Field({
  name,
  label,
  type = "text",
  as = "input",
  error,
  required,
  defaultValue,
  placeholder,
  autoComplete,
  hint,
  rows = 4,
  className,
}: {
  name: string;
  label: string;
  type?: string;
  as?: "input" | "textarea";
  error?: string;
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
  autoComplete?: string;
  hint?: string;
  rows?: number;
  className?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const errorId = error ? `${name}-error` : undefined;

  const inputClass = cn(
    "w-full border bg-ink/60 px-4 py-3 text-sm text-ivory placeholder:text-slate/50",
    "transition-colors duration-300 focus:border-gold focus:outline-none",
    error ? "border-danger" : "border-line",
    isPassword && "pr-12",
  );

  return (
    <div className={className}>
      <label
        htmlFor={name}
        className="mb-2 block text-[11px] uppercase tracking-[0.22em] text-slate"
      >
        {label}
      </label>

      <div className="relative">
        {as === "textarea" ? (
          <textarea
            id={name}
            name={name}
            rows={rows}
            required={required}
            defaultValue={defaultValue}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={errorId}
            className={inputClass}
          />
        ) : (
          <input
            id={name}
            name={name}
            type={isPassword && revealed ? "text" : type}
            required={required}
            defaultValue={defaultValue}
            placeholder={placeholder}
            autoComplete={autoComplete}
            aria-invalid={Boolean(error)}
            aria-describedby={errorId}
            className={inputClass}
          />
        )}

        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate transition-colors hover:text-gold"
          >
            {revealed ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        )}
      </div>

      {error ? (
        <p id={errorId} className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="mt-2 text-xs text-slate/70">{hint}</p>
      )}
    </div>
  );
}
