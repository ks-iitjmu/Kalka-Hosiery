import { ImageResponse } from "next/og";
import { getSiteSettings } from "@/lib/queries";

/**
 * The card shown when the site is shared on WhatsApp, Instagram or Facebook —
 * which is how most customers will encounter the link. Generated from
 * SiteSettings, so it follows whatever the shop owner writes in the admin panel.
 */

export const alt = "Woollen knitwear";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const settings = await getSiteSettings();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#0a0e1a",
          // Subtle warm glow from the lower left, mirroring the hero's mood
          backgroundImage:
            "radial-gradient(circle at 15% 85%, rgba(201,162,39,0.18), transparent 55%)",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 20,
            letterSpacing: 8,
            textTransform: "uppercase",
            color: "#c9a227",
          }}
        >
          {settings.hero.eyebrow || `Est. ${settings.establishedYear}`}
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 32,
            fontSize: 82,
            lineHeight: 1.05,
            color: "#f5f1e8",
            maxWidth: 900,
          }}
        >
          {settings.hero.heading || settings.tagline}
        </div>

        <div
          style={{
            display: "flex",
            width: 120,
            height: 2,
            marginTop: 44,
            background: "#c9a227",
          }}
        />

        <div
          style={{
            display: "flex",
            marginTop: 44,
            fontSize: 30,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#8b92a5",
          }}
        >
          {settings.businessName}
        </div>
      </div>
    ),
    size,
  );
}
