"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, MailCheck } from "lucide-react";
import {
  forgotPasswordAction,
  resetPasswordAction,
  type AuthState,
} from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

const initialState: AuthState = { status: "idle" };

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(
    forgotPasswordAction,
    initialState,
  );

  // The success message is identical whether or not the email is registered,
  // so this screen never confirms who has an account.
  if (state.status === "success") {
    return (
      <div className="flex flex-col items-start gap-4">
        <MailCheck className="size-7 text-gold" strokeWidth={1.5} />
        <p className="font-display text-2xl text-ivory">Check your email</p>
        <p className="text-sm leading-relaxed text-slate">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={state.errors?.email}
        required
      />

      {state.status === "error" && !state.errors && (
        <p className="flex items-start gap-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      )}

      <SubmitButton idle="Send Reset Link" busy="Sending…" />
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(resetPasswordAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="token" value={token} />

      <Field
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        error={state.errors?.password}
        hint="At least 8 characters."
        required
      />

      {state.status === "error" && (
        <p className="flex items-start gap-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      )}

      <SubmitButton idle="Set New Password" busy="Saving…" />
    </form>
  );
}

function SubmitButton({ idle, busy }: { idle: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full">
      {pending ? busy : idle}
    </Button>
  );
}
