import type { MetadataRoute } from "next";

import { SITE } from "@/lib/config/site";

export const dynamic = "force-static";

const ROUTES = ["", "/search", "/learn", "/compare", "/privacy", "/terms", "/support"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: `${SITE.url}${route}`,
    changeFrequency: route === "" || route === "/search" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.6,
  }));
}
