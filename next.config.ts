import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Cloudinary resizes at the edge instead of Next fetching the full-size
    // original and resizing it here — see src/lib/cloudinary-loader.ts for why.
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-loader.ts",
    // Kept for reference and for any switch back to the built-in optimizer.
    // A custom loader bypasses it: images are requested straight from the host,
    // so this list no longer gates what can render.
    remotePatterns: [
      // Product and site imagery uploaded from the admin panel
      { protocol: "https", hostname: "res.cloudinary.com" },
      // Placeholder photography used by the seed script until real photos land.
      // Safe to remove once every image comes from Cloudinary.
      { protocol: "https", hostname: "picsum.photos" },
    ],
  },
};

export default nextConfig;
