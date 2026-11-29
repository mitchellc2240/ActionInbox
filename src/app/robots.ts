import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = process.env.ACTIONINBOX_SITE_URL;
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/workspace", "/account", "/api/"] },
    ...(site && { sitemap: `${site}/sitemap.xml` }),
  };
}
