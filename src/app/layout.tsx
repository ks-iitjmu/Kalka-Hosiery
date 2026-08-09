import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { getSiteSettings } from "@/lib/queries";
import { optional } from "@/lib/env";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

/**
 * Site-wide metadata. Page titles slot into the `template`, so every page gets
 * the business name appended without repeating it. `metadataBase` makes the
 * relative OG image URLs below resolve to absolute ones, which social sites
 * require.
 */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteUrl = optional("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${settings.businessName} — ${settings.tagline}`,
      template: `%s · ${settings.businessName}`,
    },
    description: settings.hero.subhead || settings.tagline,
    applicationName: settings.businessName,
    openGraph: {
      type: "website",
      siteName: settings.businessName,
      locale: "en_IN",
      title: `${settings.businessName} — ${settings.tagline}`,
      description: settings.hero.subhead || settings.tagline,
      images: settings.hero.images[0]?.url
        ? [settings.hero.images[0].url]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: settings.businessName,
      description: settings.tagline,
    },
    robots: { index: true, follow: true },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ink text-ivory">
        {children}
      </body>
    </html>
  );
}
