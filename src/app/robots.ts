import type { MetadataRoute } from "next";
import { optional } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = optional("NEXT_PUBLIC_SITE_URL", "http://localhost:3000").replace(
    /\/$/,
    "",
  );

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Nothing here is secret — these are all auth-guarded — but they are
      // useless in search results and would waste crawl budget.
      disallow: [
        "/admin",
        "/account",
        "/checkout",
        "/cart",
        "/order/",
        "/api/",
        "/reset-password/",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
