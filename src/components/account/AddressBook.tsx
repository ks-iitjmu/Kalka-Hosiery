"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, MapPinPlus, Star, Trash2 } from "lucide-react";
import {
  addAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  type FormState,
} from "@/app/actions/account";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { cn } from "@/lib/utils";

export type SavedAddress = {
  _id: string;
  label?: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

const initialState: FormState = { status: "idle" };

export function AddressBook({ addresses }: { addresses: SavedAddress[] }) {
  const [adding, setAdding] = useState(addresses.length === 0);
  const [state, formAction] = useActionState(addAddressAction, initialState);

  // Collapse the form once an address saves successfully
  const showForm = adding && state.status !== "success";

  return (
    <div className="space-y-8">
      {addresses.length > 0 && (
        <ul className="grid gap-5 sm:grid-cols-2">
          {addresses.map((address) => (
            <li
              key={address._id}
              className={cn(
                "flex flex-col border p-6",
                address.isDefault ? "border-gold/50" : "border-line",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  {address.label && (
                    <p className="text-[11px] uppercase tracking-[0.22em] text-slate">
                      {address.label}
                    </p>
                  )}
                  <p className="mt-1 font-display text-xl text-ivory">
                    {address.name}
                  </p>
                </div>
                {address.isDefault && (
                  <span className="shrink-0 border border-gold/40 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-gold">
                    Default
                  </span>
                )}
              </div>

              <address className="mt-4 flex-1 text-sm not-italic leading-relaxed text-slate">
                {address.line1}
                {address.line2 && (
                  <>
                    <br />
                    {address.line2}
                  </>
                )}
                <br />
                {address.city}, {address.state} {address.pincode}
                <br />
                {address.phone}
              </address>

              <div className="mt-6 flex items-center gap-4 border-t border-line pt-4">
                {!address.isDefault && (
                  <form action={setDefaultAddressAction}>
                    <input type="hidden" name="addressId" value={address._id} />
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-slate transition-colors hover:text-gold"
                    >
                      <Star className="size-3.5" />
                      Make default
                    </button>
                  </form>
                )}

                <form action={deleteAddressAction} className="ml-auto">
                  <input type="hidden" name="addressId" value={address._id} />
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-slate transition-colors hover:text-danger"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      {showForm ? (
        <div className="border border-line bg-surface/40 p-7 sm:p-9">
          <h2 className="font-display text-2xl text-ivory">Add an address</h2>
          <div className="rule-gold mt-5 mb-8" />

          <form action={formAction} className="space-y-5">
            <Field
              name="label"
              label="Label (optional)"
              placeholder="Home, Office…"
              error={state.errors?.label}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                name="name"
                label="Recipient's name"
                error={state.errors?.name}
                required
              />
              <Field
                name="phone"
                label="Phone"
                type="tel"
                error={state.errors?.phone}
                required
              />
            </div>
            <Field
              name="line1"
              label="Address line 1"
              error={state.errors?.line1}
              required
            />
            <Field
              name="line2"
              label="Address line 2 (optional)"
              error={state.errors?.line2}
            />
            <div className="grid gap-5 sm:grid-cols-3">
              <Field name="city" label="City" error={state.errors?.city} required />
              <Field
                name="state"
                label="State"
                error={state.errors?.state}
                required
              />
              <Field
                name="pincode"
                label="PIN code"
                error={state.errors?.pincode}
                required
              />
            </div>

            {state.status === "error" && !state.errors && (
              <p className="flex items-center gap-2 text-sm text-danger">
                <AlertCircle className="size-4" />
                {state.message}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <SubmitButton />
              {addresses.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setAdding(false)}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setAdding(true)}>
          <MapPinPlus className="size-4" />
          Add another address
        </Button>
      )}
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save Address"}
    </Button>
  );
}
