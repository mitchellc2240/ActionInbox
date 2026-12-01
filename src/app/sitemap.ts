import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.ACTIONINBOX_SITE_URL;
  if (!site) return [];
  return ["", "/help", "/privacy", "/terms"].map((path) => ({ url: `${site}${path}`, changeFrequency: "monthly" }));
}
