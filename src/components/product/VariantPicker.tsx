"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Variant } from "@/lib/types";

/**
 * Knitwear is chosen along two axes — size and colour — so a flat list of
 * "M · Navy, M · Camel, L · Navy…" would be unusable once a product has fifteen
 * combinations. This renders one row per axis and resolves the pair back to a
 * single variant.
 *
 * Products without structured attributes (a muffler sold as one thing) fall
 * back to plain label chips, so both kinds of product work through one
 * component.
 */

export type Axes = {
  sizes: string[];
  colors: { name: string; hex?: string }[];
};

/** Distinct sizes and colours, in the order the owner entered the variants. */
export function readAxes(variants: Variant[]): Axes {
  const sizes: string[] = [];
  const colors: { name: string; hex?: string }[] = [];

  for (const variant of variants) {
    if (variant.size && !sizes.includes(variant.size)) sizes.push(variant.size);
    if (variant.color && !colors.some((c) => c.name === variant.color!.name)) {
      colors.push(variant.color);
    }
  }

  return { sizes, colors };
}

export function usesAttributes(variants: Variant[]): boolean {
  return variants.some((variant) => variant.size || variant.color);
}

/** Find the variant matching the selected pair, ignoring axes a product lacks. */
export function findVariant(
  variants: Variant[],
  size: string | undefined,
  color: string | undefined,
): Variant | undefined {
  return variants.find(
    (variant) =>
      (variant.size ?? undefined) === size &&
      (variant.color?.name ?? undefined) === color,
  );
}

export function VariantPicker({
  variants,
  selected,
  onSelect,
}: {
  variants: Variant[];
  selected: Variant;
  onSelect: (variant: Variant) => void;
}) {
  const { sizes, colors } = readAxes(variants);

  if (!usesAttributes(variants)) {
    return (
      <Axis label="Choose an option">
        <div className="flex flex-wrap gap-3">
          {variants.map((variant) => (
            <Chip
              key={variant._id}
              active={variant._id === selected._id}
              soldOut={variant.stock <= 0}
              onClick={() => onSelect(variant)}
            >
              {variant.label}
            </Chip>
          ))}
        </div>
      </Axis>
    );
  }

  const selectedColor = selected.color?.name;
  const selectedSize = selected.size;

  return (
    <div className="space-y-9">
      {colors.length > 0 && (
        <Axis label="Colour" value={selectedColor}>
          <div className="flex flex-wrap gap-3">
            {colors.map((color) => {
              // Keep the size fixed while switching colour where possible
              const target =
                findVariant(variants, selectedSize, color.name) ??
                variants.find(
                  (v) => v.color?.name === color.name && v.stock > 0,
                ) ??
                variants.find((v) => v.color?.name === color.name);

              const available = variants.some(
                (v) => v.color?.name === color.name && v.stock > 0,
              );

              return (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => target && onSelect(target)}
                  aria-label={color.name}
                  aria-pressed={color.name === selectedColor}
                  title={available ? color.name : `${color.name} — sold out`}
                  className={cn(
                    "relative flex size-11 items-center justify-center rounded-full border-2 transition-all duration-300",
                    color.name === selectedColor
                      ? "border-gold"
                      : "border-line hover:border-slate",
                    !available && "opacity-40",
                  )}
                >
                  <span
                    className="size-7 rounded-full border border-ink/40"
                    style={{ backgroundColor: color.hex ?? "#8B92A5" }}
                  />
                  {color.name === selectedColor && (
                    <Check className="absolute size-3.5 text-ivory mix-blend-difference" />
                  )}
                </button>
              );
            })}
          </div>
        </Axis>
      )}

      {sizes.length > 0 && (
        <Axis label="Size" value={selectedSize}>
          <div className="flex flex-wrap gap-3">
            {sizes.map((size) => {
              const target = findVariant(variants, size, selectedColor);
              // A size can be genuinely unavailable in the chosen colour
              const soldOut = !target || target.stock <= 0;

              return (
                <Chip
                  key={size}
                  active={size === selectedSize}
                  soldOut={soldOut}
                  onClick={() => target && onSelect(target)}
                >
                  {size}
                </Chip>
              );
            })}
          </div>
        </Axis>
      )}
    </div>
  );
}

function Axis({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.22em] text-slate">
        {label}
        {value && <span className="ml-2 text-ivory">{value}</span>}
      </p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Chip({
  active,
  soldOut,
  onClick,
  children,
}: {
  active: boolean;
  soldOut: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={soldOut}
      className={cn(
        "min-w-14 border px-5 py-3 text-sm transition-all duration-300",
        active
          ? "border-gold bg-gold/10 text-gold"
          : "border-line text-ivory/80 hover:border-slate",
        soldOut &&
          "cursor-not-allowed text-slate/40 line-through hover:border-line",
      )}
    >
      {children}
    </button>
  );
}
