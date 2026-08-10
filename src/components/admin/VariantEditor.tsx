"use client";

import { useState } from "react";
import { Grid3x3, Plus, Trash2 } from "lucide-react";
import { AdminButton } from "./ui";
import { cn } from "@/lib/utils";

export type EditableVariant = {
  label: string;
  size?: string;
  color?: { name: string; hex?: string };
  sku?: string;
  price: number;
  mrp?: number;
  stock: number;
};

/** Colours the shop already uses — offered as a starting palette. */
const PRESET_COLORS = [
  { name: "Navy", hex: "#1F2A44" },
  { name: "Charcoal", hex: "#3A3A3C" },
  { name: "Camel", hex: "#A9814F" },
  { name: "Bottle Green", hex: "#1F4436" },
  { name: "Maroon", hex: "#5E1F26" },
  { name: "Oatmeal", hex: "#D6C7AE" },
  { name: "Black", hex: "#141414" },
  { name: "Grey Melange", hex: "#8E8E93" },
];

const PRESET_SIZES = ["S", "M", "L", "XL", "XXL"];

/**
 * Editing knitwear variants by hand is painful — a jacket in 5 sizes and 3
 * colours is 15 rows. The generator builds that grid in one go from a chosen
 * set of sizes and colours; the table below then lets stock and price be
 * adjusted per row, which is where they genuinely differ.
 */
export function VariantEditor({
  name = "variants",
  initial = [],
}: {
  name?: string;
  initial?: EditableVariant[];
}) {
  const [variants, setVariants] = useState<EditableVariant[]>(initial);
  const [showGenerator, setShowGenerator] = useState(initial.length === 0);

  const [pickedSizes, setPickedSizes] = useState<string[]>([]);
  const [pickedColors, setPickedColors] = useState<typeof PRESET_COLORS>([]);
  const [customSize, setCustomSize] = useState("");
  const [newColorName, setNewColorName] = useState("");
  // A mid oatmeal, so the picker opens somewhere plausible for knitwear rather
  // than on pure black.
  const [newColorHex, setNewColorHex] = useState("#9C8F7A");
  const [colorError, setColorError] = useState<string | null>(null);
  const [basePrice, setBasePrice] = useState("");
  const [baseMrp, setBaseMrp] = useState("");
  const [baseStock, setBaseStock] = useState("10");
  const [skuPrefix, setSkuPrefix] = useState("");

  function update(index: number, patch: Partial<EditableVariant>) {
    setVariants((current) =>
      current.map((variant, i) =>
        i === index ? { ...variant, ...patch } : variant,
      ),
    );
  }

  /**
   * Adds a colour the shop doesn't stock yet and selects it straight away.
   *
   * Custom colours live in `pickedColors` rather than a separate list, exactly
   * as custom sizes live in `pickedSizes` — one source of truth for what the
   * grid will be built from, and removing one is the same click as
   * deselecting a preset.
   */
  function addCustomColor() {
    const name = newColorName.trim();
    if (!name) {
      setColorError("Give the colour a name — customers see this.");
      return;
    }

    const taken = [...PRESET_COLORS, ...pickedColors].some(
      (color) => color.name.toLowerCase() === name.toLowerCase(),
    );
    if (taken) {
      setColorError(`"${name}" is already in the list.`);
      return;
    }

    setPickedColors((current) => [...current, { name, hex: newColorHex }]);
    setNewColorName("");
    setColorError(null);
  }

  function generate() {
    const price = Number(basePrice) || 0;
    const mrp = Number(baseMrp) || undefined;
    const stock = Number(baseStock) || 0;

    const sizes = pickedSizes.length > 0 ? pickedSizes : [undefined];
    const colors = pickedColors.length > 0 ? pickedColors : [undefined];

    const generated: EditableVariant[] = [];

    for (const color of colors) {
      for (const size of sizes) {
        const label =
          [size, color?.name].filter(Boolean).join(" · ") || "Standard";

        // Don't clobber a combination that already exists — the owner may have
        // set its stock deliberately.
        const exists = variants.some(
          (v) => v.size === size && v.color?.name === color?.name,
        );
        if (exists) continue;

        generated.push({
          label,
          size,
          color,
          sku: skuPrefix
            ? [skuPrefix, size, color?.name.slice(0, 3).toUpperCase()]
                .filter(Boolean)
                .join("-")
            : undefined,
          price,
          mrp,
          stock,
        });
      }
    }

    setVariants((current) => [...current, ...generated]);
    setShowGenerator(false);
  }

  function addBlankRow() {
    setVariants((current) => [
      ...current,
      { label: "", price: 0, stock: 0 },
    ]);
  }

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(variants)} />

      {showGenerator && (
        <div className="mb-6 border border-gold/30 bg-gold/5 p-5">
          <h3 className="flex items-center gap-2 font-medium text-ivory">
            <Grid3x3 className="size-4 text-gold" />
            Build a size &amp; colour grid
          </h3>
          <p className="mt-1.5 text-sm text-slate">
            Pick the sizes and colours this style comes in and we&rsquo;ll create
            every combination. You can fix individual prices and stock counts
            afterwards.
          </p>

          <div className="mt-5">
            <p className="text-xs uppercase tracking-wider text-slate">Sizes</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {PRESET_SIZES.map((size) => (
                <Toggle
                  key={size}
                  active={pickedSizes.includes(size)}
                  onClick={() =>
                    setPickedSizes((current) =>
                      current.includes(size)
                        ? current.filter((s) => s !== size)
                        : [...current, size],
                    )
                  }
                >
                  {size}
                </Toggle>
              ))}

              {pickedSizes
                .filter((size) => !PRESET_SIZES.includes(size))
                .map((size) => (
                  <Toggle
                    key={size}
                    active
                    onClick={() =>
                      setPickedSizes((current) =>
                        current.filter((s) => s !== size),
                      )
                    }
                  >
                    {size}
                  </Toggle>
                ))}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                value={customSize}
                onChange={(event) => setCustomSize(event.target.value)}
                placeholder="Other size, e.g. 4-5Y or Free Size"
                className="min-w-52 flex-1 border border-line bg-field px-3 py-2 text-sm text-ivory placeholder:text-slate/50 focus:border-gold focus:outline-none"
              />
              <AdminButton
                type="button"
                variant="secondary"
                onClick={() => {
                  const value = customSize.trim();
                  if (!value || pickedSizes.includes(value)) return;
                  setPickedSizes((current) => [...current, value]);
                  setCustomSize("");
                }}
              >
                Add size
              </AdminButton>
            </div>
          </div>

          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-slate">Colours</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {PRESET_COLORS.map((color) => {
                const active = pickedColors.some((c) => c.name === color.name);
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() =>
                      setPickedColors((current) =>
                        active
                          ? current.filter((c) => c.name !== color.name)
                          : [...current, color],
                      )
                    }
                    className={cn(
                      "flex items-center gap-2 border px-3 py-2 text-sm transition-colors",
                      active
                        ? "border-gold text-gold"
                        : "border-line text-slate hover:border-slate",
                    )}
                  >
                    <span
                      className="size-4 rounded-full border border-ink/40"
                      style={{ backgroundColor: color.hex }}
                    />
                    {color.name}
                  </button>
                );
              })}

              {/* Colours added by hand, shown after the presets and always
                  selected — clicking one removes it, the same as a custom
                  size. */}
              {pickedColors
                .filter(
                  (color) =>
                    !PRESET_COLORS.some((preset) => preset.name === color.name),
                )
                .map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() =>
                      setPickedColors((current) =>
                        current.filter((c) => c.name !== color.name),
                      )
                    }
                    className="flex items-center gap-2 border border-gold px-3 py-2 text-sm text-gold transition-colors"
                  >
                    <span
                      className="size-4 rounded-full border border-ink/40"
                      style={{ backgroundColor: color.hex }}
                    />
                    {color.name}
                  </button>
                ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <input
                value={newColorName}
                onChange={(event) => {
                  setNewColorName(event.target.value);
                  setColorError(null);
                }}
                onKeyDown={(event) => {
                  // Enter would otherwise submit the whole product form
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCustomColor();
                  }
                }}
                placeholder="Other colour, e.g. Rust"
                // Matches the server's limit, so an over-long name is stopped
                // here rather than after the whole product is filled in
                maxLength={40}
                className="min-w-52 flex-1 border border-line bg-field px-3 py-2 text-sm text-ivory placeholder:text-slate/50 focus:border-gold focus:outline-none"
              />

              <label className="flex items-center gap-2 border border-line bg-field px-2.5 py-2 text-sm">
                <input
                  type="color"
                  value={newColorHex}
                  onChange={(event) => setNewColorHex(event.target.value)}
                  aria-label="Pick the colour"
                  className="size-6 cursor-pointer border-0 bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-line"
                />
                <span className="font-mono text-xs uppercase text-slate">
                  {newColorHex}
                </span>
              </label>

              <AdminButton
                type="button"
                variant="secondary"
                onClick={addCustomColor}
              >
                <Plus className="size-4" />
                Add colour
              </AdminButton>
            </div>

            {colorError ? (
              <p className="mt-2 text-xs text-danger">{colorError}</p>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-slate">
                Pick the swatch as close to the wool as you can — it is what
                customers see next to the size on the product page.
              </p>
            )}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            <NumberInput
              label="Price (₹)"
              value={basePrice}
              onChange={setBasePrice}
            />
            <NumberInput
              label="MRP (₹, optional)"
              value={baseMrp}
              onChange={setBaseMrp}
            />
            <NumberInput
              label="Stock each"
              value={baseStock}
              onChange={setBaseStock}
            />
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-slate">
                SKU prefix
              </label>
              <input
                value={skuPrefix}
                onChange={(event) =>
                  setSkuPrefix(event.target.value.toUpperCase())
                }
                placeholder="CBC"
                className="w-full border border-line bg-field px-3 py-2 text-sm text-ivory placeholder:text-slate/50 focus:border-gold focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <AdminButton type="button" onClick={generate}>
              Create{" "}
              {Math.max(1, pickedSizes.length) *
                Math.max(1, pickedColors.length)}{" "}
              variants
            </AdminButton>
            {variants.length > 0 && (
              <AdminButton
                type="button"
                variant="secondary"
                onClick={() => setShowGenerator(false)}
              >
                Cancel
              </AdminButton>
            )}
          </div>
        </div>
      )}

      {variants.length > 0 && (
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-175 text-sm">
            <thead className="bg-surface/60 text-left text-xs uppercase tracking-wider text-slate">
              <tr>
                <th className="px-3 py-3 font-medium">Label</th>
                <th className="px-3 py-3 font-medium">SKU</th>
                <th className="px-3 py-3 font-medium">Price ₹</th>
                <th className="px-3 py-3 font-medium">MRP ₹</th>
                <th className="px-3 py-3 font-medium">Stock</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {variants.map((variant, index) => (
                <tr key={index}>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      {variant.color?.hex && (
                        <span
                          className="size-4 shrink-0 rounded-full border border-ink/40"
                          style={{ backgroundColor: variant.color.hex }}
                        />
                      )}
                      <input
                        value={variant.label}
                        onChange={(event) =>
                          update(index, { label: event.target.value })
                        }
                        placeholder="e.g. L · Navy"
                        className="w-full min-w-32 border border-transparent bg-transparent px-2 py-1.5 text-ivory hover:border-line focus:border-gold focus:outline-none"
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={variant.sku ?? ""}
                      onChange={(event) =>
                        update(index, { sku: event.target.value })
                      }
                      className="w-28 border border-transparent bg-transparent px-2 py-1.5 text-slate hover:border-line focus:border-gold focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <CellNumber
                      value={variant.price}
                      onChange={(value) => update(index, { price: value })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <CellNumber
                      value={variant.mrp ?? ""}
                      onChange={(value) =>
                        update(index, { mrp: value || undefined })
                      }
                    />
                  </td>
                  <td className="px-3 py-2">
                    <CellNumber
                      value={variant.stock}
                      onChange={(value) => update(index, { stock: value })}
                      className={variant.stock === 0 ? "text-danger" : undefined}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setVariants((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                      aria-label={`Remove ${variant.label || "variant"}`}
                      className="p-1.5 text-slate transition-colors hover:text-danger"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {!showGenerator && (
          <AdminButton
            type="button"
            variant="secondary"
            onClick={() => setShowGenerator(true)}
          >
            <Grid3x3 className="size-4" />
            Add a size/colour grid
          </AdminButton>
        )}
        <AdminButton type="button" variant="secondary" onClick={addBlankRow}>
          <Plus className="size-4" />
          Add single variant
        </AdminButton>
      </div>

      {variants.length === 0 && (
        <p className="mt-3 text-sm text-danger">
          A product needs at least one variant before it can be saved.
        </p>
      )}
    </div>
  );
}

function Toggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "min-w-12 border px-3 py-2 text-sm transition-colors",
        active
          ? "border-gold bg-gold/10 text-gold"
          : "border-line text-slate hover:border-slate",
      )}
    >
      {children}
    </button>
  );
}

function NumberInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs uppercase tracking-wider text-slate">
        {label}
      </label>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full border border-line bg-field px-3 py-2 text-sm text-ivory focus:border-gold focus:outline-none"
      />
    </div>
  );
}

function CellNumber({
  value,
  onChange,
  className,
}: {
  value: number | string;
  onChange: (value: number) => void;
  className?: string;
}) {
  return (
    <input
      type="number"
      min={0}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className={cn(
        "w-24 border border-transparent bg-transparent px-2 py-1.5 text-ivory hover:border-line focus:border-gold focus:outline-none",
        className,
      )}
    />
  );
}
