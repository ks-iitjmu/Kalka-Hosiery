/**
 * Browser-side Cloudinary upload, shared by every image control in the admin
 * panel (the multi-image ImageManager and the single-slot ImageField).
 *
 * The file goes straight from the browser to Cloudinary — our server only signs
 * the request, so a large photograph never passes through it. The signature is
 * short-lived and scoped to one folder, which is why it is fetched per upload
 * batch rather than cached.
 */

export type ManagedImage = { url: string; publicId?: string; alt?: string };

export async function uploadToCloudinary(
  files: FileList | File[],
): Promise<ManagedImage[]> {
  const signatureResponse = await fetch("/api/admin/upload-signature", {
    method: "POST",
  });

  if (!signatureResponse.ok) {
    const body = await signatureResponse.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not start the upload.");
  }

  const { signature, timestamp, apiKey, cloudName, folder } =
    await signatureResponse.json();

  const uploaded: ManagedImage[] = [];

  for (const file of Array.from(files)) {
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", apiKey);
    body.append("timestamp", String(timestamp));
    body.append("signature", signature);
    body.append("folder", folder);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: "POST", body },
    );

    if (!response.ok) throw new Error(`Upload failed for ${file.name}.`);

    const result = await response.json();
    uploaded.push({
      url: result.secure_url,
      publicId: result.public_id,
      alt: "",
    });
  }

  return uploaded;
}
