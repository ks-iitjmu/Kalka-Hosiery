"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { AdminButton } from "./ui";
import { ImageField } from "./ImageField";

/**
 * Editor for the site's repeatable sections — the stats strip, the "why choose
 * us" features, the testimonials, and the Our Story chapters.
 *
 * Rows are submitted as one hidden JSON field, the same pattern the variant and
 * image editors use, so the parent stays a plain `<form>` with no client-side
 * form library.
 */

export type FieldSpec = {
  name: string;
  label: string;
  /**
   * `select` needs `options`; `textarea` renders multi-line; `image` renders an
   * upload-or-paste-URL slot and stores the resulting URL as the field value.
   */
  type?: "text" | "textarea" | "select" | "image";
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  /** `textarea` only — defaults to 3. */
  rows?: number;
  /** Rows of prose need the width; short fields sit two to a line. */
  fullWidth?: boolean;
};

export type Row = Record<string, string>;

export function RepeatableRows({
  name,
  fields,
  initial,
  addLabel,
  max = 12,
  emptyHint,
}: {
  name: string;
  fields: FieldSpec[];
  initial: Row[];
  addLabel: string;
  max?: number;
  emptyHint?: string;
}) {
  const [rows, setRows] = useState<Row[]>(initial);

  function update(index: number, field: string, value: string) {
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    setRows((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />

      {rows.length === 0 && emptyHint && (
        <p className="mb-4 border border-line bg-ink/40 px-4 py-3 text-sm text-slate">
          {emptyHint}
        </p>
      )}

      <ul className="space-y-4">
        {rows.map((row, index) => (
          <li key={index} className="border border-line bg-ink/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-slate">
                #{index + 1}
              </span>
              <div className="flex items-center gap-1">
                <IconButton
                  label="Move up"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ChevronUp className="size-4" />
                </IconButton>
                <IconButton
                  label="Move down"
                  disabled={index === rows.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ChevronDown className="size-4" />
                </IconButton>
                <IconButton
                  label="Remove"
                  danger
                  onClick={() =>
                    setRows((current) => current.filter((_, i) => i !== index))
                  }
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((field) => (
                <div
                  key={field.name}
                  className={
                    field.type === "textarea" || field.fullWidth
                      ? "sm:col-span-2"
                      : ""
                  }
                >
                  <label className="mb-1.5 block text-xs uppercase tracking-wider text-slate">
                    {field.label}
                  </label>

                  {field.type === "image" ? (
                    <ImageField
                      value={row[field.name] ?? ""}
                      onChange={(url) => update(index, field.name, url)}
                    />
                  ) : field.type === "textarea" ? (
                    <textarea
                      rows={field.rows ?? 3}
                      value={row[field.name] ?? ""}
                      placeholder={field.placeholder}
                      onChange={(event) =>
                        update(index, field.name, event.target.value)
                      }
                      className="w-full border border-line bg-ink/60 px-3 py-2 text-sm leading-relaxed text-ivory placeholder:text-slate/40 focus:border-gold focus:outline-none"
                    />
                  ) : field.type === "select" ? (
                    <select
                      value={row[field.name] ?? ""}
                      onChange={(event) =>
                        update(index, field.name, event.target.value)
                      }
                      className="w-full border border-line bg-ink/60 px-3 py-2 text-sm text-ivory focus:border-gold focus:outline-none"
                    >
                      {field.options?.map((option) => (
                        <option
                          key={option.value}
                          value={option.value}
                          className="bg-ink"
                        >
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={row[field.name] ?? ""}
                      placeholder={field.placeholder}
                      onChange={(event) =>
                        update(index, field.name, event.target.value)
                      }
                      className="w-full border border-line bg-ink/60 px-3 py-2 text-sm text-ivory placeholder:text-slate/40 focus:border-gold focus:outline-none"
                    />
                  )}

                  {field.hint && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate">
                      {field.hint}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {rows.length < max && (
        <AdminButton
          type="button"
          variant="secondary"
          className="mt-4"
          onClick={() =>
            setRows((current) => [
              ...current,
              Object.fromEntries(
                fields.map((field) => [
                  field.name,
                  field.type === "select"
                    ? (field.options?.[0]?.value ?? "")
                    : "",
                ]),
              ),
            ])
          }
        >
          <Plus className="size-4" />
          {addLabel}
        </AdminButton>
      )}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex size-8 items-center justify-center text-slate transition-colors disabled:opacity-30 ${
        danger ? "hover:text-danger" : "hover:text-gold"
      }`}
    >
      {children}
    </button>
  );
}
