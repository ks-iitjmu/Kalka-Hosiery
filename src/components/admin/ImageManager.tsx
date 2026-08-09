"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { GripVertical, ImagePlus, Link2, Loader2, X } from "lucide-react";
import { AdminButton } from "./ui";
import { cn } from "@/lib/utils";
import { uploadToCloudinary, type ManagedImage } from "@/lib/upload-client";

export type { ManagedImage };

/**
 * Product image list.
 *
 * Uploads go straight to Cloudinary using a signature fetched from our server.
 * When Cloudinary isn't configured the uploader falls back to pasting an image
 * URL, so the panel stays usable before that account exists.
 *
 * The images are submitted as a single hidden JSON field, which keeps the
 * parent a plain `<form>` with no client-side form library.
 */
export function ImageManager({
  name = "images",
  initial = [],
  /** Cap the list. `1` turns this into a single-image picker. */
  max = 10,
  hint,
}: {
  name?: string;
  initial?: ManagedImage[];
  max?: number;
  hint?: string;
}) {
  const [images, setImages] = useState<ManagedImage[]>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [urlMode, setUrlMode] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const urlInput = useRef<HTMLInputElement>(null);

  const single = max === 1;
  // A single-image slot always keeps its controls visible — picking a new one
  // replaces what's there. Forcing "delete, then add" for a slot that only ever
  // holds one image is a needless extra step.
  const full = !single && images.length >= max;

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    setBusy(true);
    setError(null);

    try {
      const uploaded = await uploadToCloudinary(files);

      setImages((current) =>
        single ? uploaded.slice(-1) : [...current, ...uploaded].slice(0, max),
      );
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Something went wrong.",
      );
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function addUrl() {
    const value = urlInput.current?.value.trim();
    if (!value) return;

    try {
      // Reject anything that isn't a real absolute URL before it reaches the DB
      new URL(value);
    } catch {
      setError("That doesn't look like a valid image URL.");
      return;
    }

    setImages((current) =>
      single
        ? [{ url: value, alt: "" }]
        : [...current, { url: value, alt: "" }].slice(0, max),
    );
    setError(null);
    if (urlInput.current) urlInput.current.value = "";
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;

    setImages((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(images)} />

      {images.length > 0 && (
        <ul className={cn("mb-5 grid gap-4", single ? "max-w-56 grid-cols-1" : "grid-cols-2 sm:grid-cols-4")}>
          {images.map((image, index) => (
            <li key={`${image.url}-${index}`} className="group relative">
              <div className="relative aspect-square overflow-hidden border border-line bg-ink">
                <Image
                  src={image.url}
                  alt={image.alt || ""}
                  fill
                  sizes="20vw"
                  className="object-cover"
                />
                {index === 0 && !single && (
                  <span className="absolute left-2 top-2 bg-gold px-2 py-0.5 text-[10px] uppercase tracking-wider text-ink">
                    Main
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-center gap-1">
                {!single && (
                  <>
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label="Move image earlier"
                  className="flex size-7 items-center justify-center border border-line text-slate transition-colors hover:text-gold disabled:opacity-30"
                >
                  <GripVertical className="size-3.5 rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === images.length - 1}
                  aria-label="Move image later"
                  className="flex size-7 items-center justify-center border border-line text-slate transition-colors hover:text-gold disabled:opacity-30"
                >
                  <GripVertical className="size-3.5 -rotate-90" />
                </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setImages((current) =>
                      current.filter((_, i) => i !== index),
                    )
                  }
                  aria-label="Remove image"
                  className="ml-auto flex size-7 items-center justify-center border border-line text-slate transition-colors hover:border-danger/50 hover:text-danger"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {full ? null : urlMode ? (
        <div className="flex flex-wrap gap-2">
          <input
            ref={urlInput}
            type="url"
            placeholder="https://…"
            className="min-w-60 flex-1 border border-line bg-ink/60 px-3 py-2 text-sm text-ivory placeholder:text-slate/50 focus:border-gold focus:outline-none"
          />
          <AdminButton type="button" variant="secondary" onClick={addUrl}>
            Add
          </AdminButton>
          <AdminButton
            type="button"
            variant="secondary"
            onClick={() => setUrlMode(false)}
          >
            Cancel
          </AdminButton>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple={!single}
            hidden
            onChange={(event) => handleFiles(event.target.files)}
          />
          <AdminButton
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
          >
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <ImagePlus className="size-4" />
                {single
                  ? images.length > 0
                    ? "Replace image"
                    : "Upload image"
                  : "Upload images"}
              </>
            )}
          </AdminButton>

          <AdminButton
            type="button"
            variant="secondary"
            onClick={() => setUrlMode(true)}
          >
            <Link2 className="size-4" />
            Paste a URL
          </AdminButton>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      <p className="mt-3 text-xs leading-relaxed text-slate">
        {hint ??
          (single
            ? "Upload from your phone or computer, or paste a link to an image already online."
            : "Upload from your phone or computer, or paste a link. The first image is the one shown on listings — use the arrows to reorder.")}
      </p>
    </div>
  );
}
