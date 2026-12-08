import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/courses", "/programs"],
      disallow: [
        "/admin/",
        "/dashboard",
        "/checkout",
        "/cart",
        "/community/",
        "/learn/",
        "/orders/",
        "/settings/",
      ],
    },
    sitemap: "https://pathfinder.ng/sitemap.xml",
  };
}
