"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { updateProfileAction, type FormState } from "@/app/actions/account";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

const initialState: FormState = { status: "idle" };

export function ProfileForm({
  name,
  phone,
  email,
}: {
  name: string;
  phone?: string;
  email: string;
}) {
  const [state, formAction] = useActionState(updateProfileAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <Field name="name" label="Full name" defaultValue={name} required />

      <Field
        name="phone"
        label="Phone"
        type="tel"
        defaultValue={phone}
        error={state.errors?.phone}
        hint="We only call if there's a question about an order."
      />

      <div>
        <label className="mb-2 block text-[11px] uppercase tracking-[0.22em] text-slate">
          Email
        </label>
        <input
          value={email}
          disabled
          className="w-full border border-line bg-ink/30 px-4 py-3 text-sm text-slate"
        />
        <p className="mt-2 text-xs text-slate/70">
          Your email is the name on your account and can&rsquo;t be changed here.
          Ring the shop if you need it moved.
        </p>
      </div>

      {state.status === "success" && (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="size-4" />
          {state.message}
        </p>
      )}

      {state.status === "error" && !state.errors && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="size-4" />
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
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save Changes"}
    </Button>
  );
}
