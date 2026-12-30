import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getYouTubeFeed } from "@/lib/feeds";

export const revalidate = 900;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = ["/", "/works", "/podcast", "/collaborate", "/about", "/shop", "/contact", "/privacy", "/terms"];
  const { works } = await getYouTubeFeed();
  const workRoutes = works.map((work) => `/works/${work.slug}`);
  return [...routes, ...workRoutes].map((path) => ({ url: new URL(path, site.url).href }));
}
