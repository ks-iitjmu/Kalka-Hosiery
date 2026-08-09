"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle } from "lucide-react";
import { registerAction, type AuthState } from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

const initialState: AuthState = { status: "idle" };

export function RegisterForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(registerAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}

      <Field
        name="name"
        label="Full name"
        autoComplete="name"
        error={state.errors?.name}
        required
      />

      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={state.errors?.email}
        required
      />

      <Field
        name="phone"
        label="Phone (optional)"
        type="tel"
        autoComplete="tel"
        error={state.errors?.phone}
        hint="We only use this if there's a question about your order."
      />

      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        error={state.errors?.password}
        hint="At least 8 characters. A short phrase works well."
        required
      />

      {state.status === "error" && !state.errors && (
        <p className="flex items-start gap-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full">
      {pending ? "Creating account…" : "Create Account"}
    </Button>
  );
}
