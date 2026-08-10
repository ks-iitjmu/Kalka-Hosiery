import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { getSiteSettings } from "@/lib/queries";
import { siteUrl } from "@/lib/env";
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
  return {
    metadataBase: new URL(siteUrl()),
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

/**
 * Sets the theme before the browser paints anything.
 *
 * This has to be a blocking inline script in <head>. React cannot do it: the
 * server has no way to know a visitor's stored preference, so any React-driven
 * switch necessarily happens after hydration — by which time a dark-theme
 * visitor has already been shown a flash of cream. Reading localStorage here,
 * synchronously, is the only way to have the right theme on the first frame.
 *
 * An explicit choice wins; otherwise fall back to the operating system's.
 */
const THEME_INIT = `
try {
  var stored = localStorage.getItem('theme');
  document.documentElement.dataset.theme =
    stored === 'dark' || stored === 'light'
      ? stored
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch (e) {
  document.documentElement.dataset.theme = 'light';
}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
      // The script fills this in before paint. Seeding it here keeps the
      // server and client markup identical, so React has nothing to complain
      // about, and leaves a sane value if scripting is off.
      data-theme="light"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="min-h-full flex flex-col bg-ink text-ivory">
        {children}
      </body>
    </html>
  );
}
