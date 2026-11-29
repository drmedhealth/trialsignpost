import type { MetadataRoute } from "next";

import { SITE } from "@/lib/config/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/saved", "/settings", "/doctor"] },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
