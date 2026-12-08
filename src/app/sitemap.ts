import type { MetadataRoute } from "next";

const SITE_URL = "https://pathfinder.ng";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: SITE_URL + "/programs",
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: SITE_URL + "/courses",
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];
}
