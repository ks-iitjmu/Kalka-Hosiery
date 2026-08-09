"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Link2, Loader2, X } from "lucide-react";
import { uploadToCloudinary } from "@/lib/upload-client";
import { AdminButton } from "./ui";

/**
 * Single image slot as a **controlled** field — it reports a URL string through
 * `onChange` rather than writing its own hidden input.
 *
 * That is the whole reason it exists alongside `ImageManager`: rows inside
 * `RepeatableRows` are held in the parent's state and serialised together as
 * one JSON field, so a control that submitted itself would never make it into
 * the row. Both share the upload path in `lib/upload-client`.
 */
export function ImageField({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [urlMode, setUrlMode] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const urlInput = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    setBusy(true);
    setError(null);

    try {
      const [uploaded] = await uploadToCloudinary(files);
      if (uploaded) onChange(uploaded.url);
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
    const next = urlInput.current?.value.trim();
    if (!next) return;

    try {
      // Reject anything that isn't a real absolute URL before it reaches the DB
      new URL(next);
    } catch {
      setError("That doesn't look like a valid image URL.");
      return;
    }

    onChange(next);
    setError(null);
    setUrlMode(false);
  }

  return (
    <div>
      {value && (
        <div className="mb-3 flex items-start gap-3">
          <span className="relative size-20 shrink-0 overflow-hidden border border-line bg-ink">
            <Image
              src={value}
              alt=""
              fill
              sizes="80px"
              className="object-cover"
            />
          </span>
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Remove image"
            className="flex size-7 items-center justify-center border border-line text-slate transition-colors hover:border-danger/50 hover:text-danger"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {urlMode ? (
        <div className="flex flex-wrap gap-2">
          <input
            ref={urlInput}
            type="url"
            placeholder="https://…"
            className="min-w-48 flex-1 border border-line bg-ink/60 px-3 py-2 text-sm text-ivory placeholder:text-slate/50 focus:border-gold focus:outline-none"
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
                {value ? "Replace" : "Upload"}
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

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
