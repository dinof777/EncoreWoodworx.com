import type { MetadataRoute } from "next";
import { getPublicPages } from "@/lib/publicPages";

export const revalidate = 3600;

const SITE = "https://www.encorewoodworx.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await getPublicPages();
  return pages.map((p) => ({
    url: `${SITE}${p.path}`,
    lastModified: p.lastModified,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
