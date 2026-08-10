import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();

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
