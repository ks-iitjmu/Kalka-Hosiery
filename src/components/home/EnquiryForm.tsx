"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2 } from "lucide-react";
import { submitEnquiry, type EnquiryState } from "@/app/actions/enquiry";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const initialState: EnquiryState = { status: "idle" };

export function EnquiryForm() {
  const [state, formAction] = useActionState(submitEnquiry, initialState);

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-start gap-4 border border-gold/35 bg-surface/50 p-8">
        <CheckCircle2 className="size-7 text-gold" strokeWidth={1.5} />
        <p className="font-display text-2xl text-ivory">Message received</p>
        <p className="text-sm leading-relaxed text-slate">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <Field name="name" label="Your name" error={state.errors?.name} required />
      <Field
        name="phone"
        label="Phone number"
        type="tel"
        error={state.errors?.phone}
        required
      />
      <Field
        name="email"
        label="Email (optional)"
        type="email"
        error={state.errors?.email}
      />
      <Field
        name="message"
        label="How can we help?"
        as="textarea"
        error={state.errors?.message}
        required
      />

      {state.status === "error" && !state.errors && (
        <p className="text-sm text-danger">{state.message}</p>
      )}

      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? "Sending…" : "Send Enquiry"}
    </Button>
  );
}

function Field({
  name,
  label,
  type = "text",
  as = "input",
  error,
  required,
}: {
  name: string;
  label: string;
  type?: string;
  as?: "input" | "textarea";
  error?: string;
  required?: boolean;
}) {
  const shared = cn(
    "w-full border bg-ink/60 px-4 py-3 text-sm text-ivory placeholder:text-slate/50",
    "transition-colors duration-300 focus:border-gold focus:outline-none",
    error ? "border-danger" : "border-line",
  );

  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-[11px] uppercase tracking-[0.22em] text-slate"
      >
        {label}
      </label>

      {as === "textarea" ? (
        <textarea id={name} name={name} rows={4} required={required} className={shared} />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          required={required}
          className={shared}
        />
      )}

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
