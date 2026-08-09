"use client";

/**
 * Image loader for `next/image`.
 *
 * Cloudinary URLs are rewritten to ask Cloudinary itself for a resized,
 * format-negotiated image; everything else is handed back untouched.
 *
 * Why this exists rather than Next's built-in optimizer: the optimizer fetches
 * the original file to the server, resizes it there, and gives that fetch a
 * hard seven-second budget. The photographs uploaded from the admin panel are
 * full-resolution PNGs — several megabytes each — and on a slow connection the
 * download alone overran the budget, so the optimizer returned 500 for some
 * images and not others depending on how the network felt.
 *
 * Cloudinary resizes at the edge and has already stored the file, so there is
 * no multi-megabyte transfer to lose the race:
 *
 *   f_auto  WebP or AVIF when the browser accepts it, the original otherwise
 *   q_auto  quality chosen per image rather than a fixed number
 *   w_<n>   the width `next/image` actually asked for, from `sizes`
 *   c_limit never upscale past the original
 *
 * The transformation goes into the URL path, so each variant is a distinct,
 * permanently cacheable CDN object.
 */

/** `.../upload/` optionally followed by an existing transformation segment. */
const UPLOAD_SEGMENT = /\/image\/upload\//;

export default function cloudinaryLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  if (!src.includes("res.cloudinary.com") || !UPLOAD_SEGMENT.test(src)) {
    // Local files and pasted third-party links are served as they are. Without
    // the built-in optimizer there is no allow-list to fall foul of, so a link
    // to any host renders instead of throwing.
    return src;
  }

  const transformation = [
    "f_auto",
    `q_auto:${quality && quality < 75 ? "eco" : "good"}`,
    `w_${width}`,
    "c_limit",
  ].join(",");

  // Only the first occurrence, in case the public id itself contains the path
  return src.replace(UPLOAD_SEGMENT, `/image/upload/${transformation}/`);
}
