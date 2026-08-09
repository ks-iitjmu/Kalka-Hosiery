"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  createProductAction,
  updateProductAction,
  type AdminFormState,
} from "@/app/actions/admin-products";
import { ImageManager, type ManagedImage } from "./ImageManager";
import { VariantEditor, type EditableVariant } from "./VariantEditor";
import { AdminButton, Panel } from "./ui";
import { slugify } from "@/lib/utils";

const initialState: AdminFormState = { status: "idle" };

export type ProductFormValues = {
  id?: string;
  name: string;
  slug: string;
  shortDescription?: string;
  description: string;
  category: string;
  images: ManagedImage[];
  variants: EditableVariant[];
  isActive: boolean;
  isFeatured: boolean;
};

export function ProductForm({
  product,
  categories,
}: {
  product?: ProductFormValues;
  categories: { _id: string; name: string }[];
}) {
  const isEdit = Boolean(product?.id);
  const [state, formAction] = useActionState(
    isEdit ? updateProductAction : createProductAction,
    initialState,
  );

  // Mirror the name into the slug until the owner edits the slug themselves
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product?.slug));

  return (
    <form action={formAction} className="space-y-6">
      {isEdit && <input type="hidden" name="id" value={product!.id} />}

      <Panel title="Basics">
        <div className="space-y-5">
          <TextField
            name="name"
            label="Product name"
            value={name}
            onChange={(value) => {
              setName(value);
              if (!slugTouched) setSlug(slugify(value));
            }}
            error={state.errors?.name}
            required
          />

          <TextField
            name="slug"
            label="Web address"
            value={slug}
            onChange={(value) => {
              setSlug(value);
              setSlugTouched(true);
            }}
            prefix="/products/"
            hint="Changing this breaks any existing links to the product."
            error={state.errors?.slug}
          />

          <TextField
            name="shortDescription"
            label="Short description"
            defaultValue={product?.shortDescription}
            hint="One line, shown under the name on listing pages."
            error={state.errors?.shortDescription}
          />

          <div>
            <label
              htmlFor="description"
              className="mb-1.5 block text-xs uppercase tracking-wider text-slate"
            >
              Full description
            </label>
            <textarea
              id="description"
              name="description"
              rows={8}
              defaultValue={product?.description}
              className="w-full border border-line bg-ink/60 px-3 py-2.5 text-sm leading-relaxed text-ivory focus:border-gold focus:outline-none"
              required
            />
            <p className="mt-1.5 text-xs text-slate">
              Leave a blank line between paragraphs. Good place for wool type and
              washing instructions.
            </p>
            {state.errors?.description && (
              <p className="mt-1.5 text-xs text-danger">
                {state.errors.description}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="category"
              className="mb-1.5 block text-xs uppercase tracking-wider text-slate"
            >
              Category
            </label>
            <select
              id="category"
              name="category"
              defaultValue={product?.category ?? ""}
              className="w-full border border-line bg-ink/60 px-3 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
              required
            >
              <option value="" disabled>
                Choose a category…
              </option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
            {state.errors?.category && (
              <p className="mt-1.5 text-xs text-danger">
                {state.errors.category}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-6 border-t border-line pt-5">
            <Checkbox
              name="isActive"
              label="Visible in the shop"
              defaultChecked={product?.isActive ?? true}
            />
            <Checkbox
              name="isFeatured"
              label="Show on the home page"
              defaultChecked={product?.isFeatured ?? false}
            />
          </div>
        </div>
      </Panel>

      <Panel title="Photos" description="The first one is used on listings.">
        <ImageManager initial={product?.images ?? []} />
      </Panel>

      <Panel
        title="Sizes, colours, prices and stock"
        description="Each combination is priced and counted separately."
      >
        <VariantEditor initial={product?.variants ?? []} />
        {state.errors?.variants && (
          <p className="mt-3 text-sm text-danger">{state.errors.variants}</p>
        )}
      </Panel>

      {state.status === "success" && (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="size-4" />
          {state.message}
        </p>
      )}

      {state.status === "error" && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="size-4" />
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <SubmitButton isEdit={isEdit} />
        <AdminButton href="/admin/products" variant="secondary">
          Back to products
        </AdminButton>
      </div>
    </form>
  );
}

function SubmitButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  return (
    <AdminButton type="submit" disabled={pending}>
      {pending ? "Saving…" : isEdit ? "Save Changes" : "Create Product"}
    </AdminButton>
  );
}

function TextField({
  name,
  label,
  value,
  onChange,
  defaultValue,
  hint,
  error,
  prefix,
  required,
}: {
  name: string;
  label: string;
  value?: string;
  onChange?: (value: string) => void;
  defaultValue?: string;
  hint?: string;
  error?: string;
  prefix?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 block text-xs uppercase tracking-wider text-slate"
      >
        {label}
      </label>
      <div className="flex items-stretch">
        {prefix && (
          <span className="flex items-center border border-r-0 border-line bg-surface px-3 text-sm text-slate">
            {prefix}
          </span>
        )}
        <input
          id={name}
          name={name}
          value={value}
          defaultValue={onChange ? undefined : defaultValue}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          required={required}
          className="w-full border border-line bg-ink/60 px-3 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate">{hint}</p>
      )}
    </div>
  );
}

function Checkbox({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ivory">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-4 accent-gold"
      />
      {label}
    </label>
  );
}
