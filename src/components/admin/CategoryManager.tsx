"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteCategoryAction,
  moveCategoryAction,
  saveCategoryAction,
} from "@/app/actions/admin-misc";
import type { AdminFormState } from "@/app/actions/admin-products";
import { ImageManager } from "./ImageManager";
import { AdminButton, EmptyRow, Panel, Table } from "./ui";
import { slugify } from "@/lib/utils";

export type AdminCategory = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: { url?: string };
  sortOrder: number;
  productCount: number;
};

const initialState: AdminFormState = { status: "idle" };

export function CategoryManager({
  categories,
}: {
  categories: AdminCategory[];
}) {
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [creating, setCreating] = useState(false);

  // Stable identity: the form closes itself from an effect, and an inline arrow
  // would re-run that effect on every render of the list.
  const closeForm = useCallback(() => {
    setEditing(null);
    setCreating(false);
  }, []);

  const showForm = creating || editing !== null;

  return (
    <div className="space-y-6">
      <Table head={["Order", "Category", "Web address", "Products", ""]}>
        {categories.length === 0 && (
          <EmptyRow colSpan={5}>
            No categories yet. Add one before creating products.
          </EmptyRow>
        )}

        {categories.map((category, index) => (
          <tr key={category._id}>
            <td className="px-4 py-3">
              {/* Arrows rather than a number to type — the shop owner should
                  never have to reason about sort values. */}
              <div className="flex items-center gap-1">
                <MoveButton
                  id={category._id}
                  direction="up"
                  disabled={index === 0}
                  label={`Move ${category.name} up`}
                >
                  <ChevronUp className="size-4" />
                </MoveButton>
                <MoveButton
                  id={category._id}
                  direction="down"
                  disabled={index === categories.length - 1}
                  label={`Move ${category.name} down`}
                >
                  <ChevronDown className="size-4" />
                </MoveButton>
              </div>
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                {category.image?.url && (
                  <span className="relative size-10 shrink-0 overflow-hidden border border-line bg-ink">
                    <Image
                      src={category.image.url}
                      alt=""
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </span>
                )}
                <span>
                  <span className="block font-medium text-ivory">
                    {category.name}
                  </span>
                  {category.description && (
                    <span className="block text-xs text-slate">
                      {category.description}
                    </span>
                  )}
                </span>
              </div>
            </td>
            <td className="px-4 py-3 font-mono text-xs text-slate">
              /{category.slug}
            </td>
            <td className="px-4 py-3 text-slate">{category.productCount}</td>
            <td className="px-4 py-3">
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(category);
                    setCreating(false);
                  }}
                  aria-label={`Edit ${category.name}`}
                  className="flex size-8 items-center justify-center text-slate transition-colors hover:text-gold"
                >
                  <Pencil className="size-4" />
                </button>

                {/* Categories still holding products can't be deleted — the
                    server refuses too, this just explains why up front. */}
                {category.productCount === 0 ? (
                  <form action={deleteCategoryAction}>
                    <input type="hidden" name="id" value={category._id} />
                    <button
                      type="submit"
                      aria-label={`Delete ${category.name}`}
                      className="flex size-8 items-center justify-center text-slate transition-colors hover:text-danger"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </form>
                ) : (
                  <span
                    title="Move or delete its products first"
                    className="flex size-8 cursor-not-allowed items-center justify-center text-slate/30"
                  >
                    <Trash2 className="size-4" />
                  </span>
                )}
              </div>
            </td>
          </tr>
        ))}
      </Table>

      {showForm ? (
        <CategoryForm
          key={editing?._id ?? "new"}
          category={editing}
          onDone={closeForm}
        />
      ) : (
        <AdminButton type="button" onClick={() => setCreating(true)}>
          <Plus className="size-4" />
          New category
        </AdminButton>
      )}
    </div>
  );
}

function MoveButton({
  id,
  direction,
  disabled,
  label,
  children,
}: {
  id: string;
  direction: "up" | "down";
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span
        aria-hidden
        className="flex size-8 items-center justify-center text-slate/25"
      >
        {children}
      </span>
    );
  }

  return (
    <form action={moveCategoryAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction} />
      <button
        type="submit"
        aria-label={label}
        title={label}
        className="flex size-8 items-center justify-center text-slate transition-colors hover:text-gold"
      >
        {children}
      </button>
    </form>
  );
}

function CategoryForm({
  category,
  onDone,
}: {
  category: AdminCategory | null;
  onDone: () => void;
}) {
  const [state, formAction] = useActionState(saveCategoryAction, initialState);

  // The action revalidates the list, so a saved category is already visible
  // behind the form. Closing on success means "Create category" doesn't leave a
  // filled-in form sitting there looking like it still needs submitting.
  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(category));

  return (
    <Panel
      title={category ? `Edit ${category.name}` : "New category"}
      description="Categories group products in the shop and appear as tiles on the home page."
    >
      <form action={formAction} className="space-y-5">
        {category && <input type="hidden" name="id" value={category._id} />}

        <div className="grid gap-5 sm:grid-cols-2">
          <Text
            name="name"
            label="Name"
            value={name}
            onChange={(value) => {
              setName(value);
              if (!slugTouched) setSlug(slugify(value));
            }}
            error={state.errors?.name}
            required
          />
          <Text
            name="slug"
            label="Web address"
            value={slug}
            onChange={(value) => {
              setSlug(value);
              setSlugTouched(true);
            }}
            error={state.errors?.slug}
          />
        </div>

        <Text
          name="description"
          label="Short description"
          defaultValue={category?.description}
          error={state.errors?.description}
        />

        <div>
          <p className="mb-1.5 text-xs uppercase tracking-wider text-slate">
            Tile image
          </p>
          <ImageManager
            name="image"
            max={1}
            initial={category?.image?.url ? [{ url: category.image.url }] : []}
            hint="Shown on the home page tiles and at the top of the category. Upload from your phone or computer, or paste a link. Tall photographs work best."
          />
          {state.errors?.image && (
            <p className="mt-2 text-xs text-danger">{state.errors.image}</p>
          )}
        </div>

        {state.status === "error" && !state.errors && (
          <p className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="size-4" />
            {state.message}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <SaveButton isEdit={Boolean(category)} />
          <AdminButton type="button" variant="secondary" onClick={onDone}>
            <X className="size-4" />
            Close
          </AdminButton>
        </div>
      </form>
    </Panel>
  );
}

function SaveButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  return (
    <AdminButton type="submit" disabled={pending}>
      {pending ? "Saving…" : isEdit ? "Save Changes" : "Create Category"}
    </AdminButton>
  );
}

function Text({
  name,
  label,
  value,
  onChange,
  defaultValue,
  type = "text",
  error,
  required,
}: {
  name: string;
  label: string;
  value?: string;
  onChange?: (value: string) => void;
  defaultValue?: string;
  type?: string;
  error?: string;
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
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        defaultValue={onChange ? undefined : defaultValue}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        required={required}
        className="w-full border border-line bg-ink/60 px-3 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
      />
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}
