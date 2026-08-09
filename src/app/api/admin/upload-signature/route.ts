import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { cloudinaryConfigured, createUploadSignature } from "@/lib/cloudinary";

/**
 * Hands the admin panel a one-shot signature for a direct Cloudinary upload.
 * Admin-only and re-checked against the database — a signature is effectively
 * permission to write to our media library.
 */
export async function POST() {
  try {
    await requireAdmin();
  } catch {
    // Same response an unknown route would give — don't confirm this exists
    return new NextResponse(null, { status: 404 });
  }

  if (!cloudinaryConfigured) {
    return NextResponse.json(
      {
        error:
          "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to .env.local, or paste an image URL instead.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json(createUploadSignature());
}
