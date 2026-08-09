import "server-only";

import { v2 as cloudinary } from "cloudinary";
import { optional } from "./env";

/**
 * Signed direct-to-Cloudinary uploads.
 *
 * The browser uploads the file straight to Cloudinary rather than through our
 * server, so large images never occupy a serverless function. The API secret
 * stays on the server — the browser only ever receives a short-lived signature
 * for one specific upload.
 */

const cloudName = optional("CLOUDINARY_CLOUD_NAME");
const apiKey = optional("CLOUDINARY_API_KEY");
const apiSecret = optional("CLOUDINARY_API_SECRET");

export const cloudinaryConfigured = Boolean(cloudName && apiKey && apiSecret);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export const UPLOAD_FOLDER = "store";

export type UploadSignature = {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
};

export function createUploadSignature(): UploadSignature {
  if (!cloudinaryConfigured) {
    throw new Error("Cloudinary is not configured.");
  }

  const timestamp = Math.round(Date.now() / 1000);

  // Only these params are signed, so the browser cannot upload somewhere else
  // or with different settings than we authorised.
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder: UPLOAD_FOLDER },
    apiSecret,
  );

  return {
    signature,
    timestamp,
    apiKey,
    cloudName,
    folder: UPLOAD_FOLDER,
  };
}

/** Best-effort cleanup so deleted products don't leave orphaned images. */
export async function destroyImage(publicId: string): Promise<void> {
  if (!cloudinaryConfigured || !publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    // A failed cleanup must never block deleting the product itself
    console.error("[cloudinary] destroy failed", publicId, error);
  }
}
