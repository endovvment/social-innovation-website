import { readdirSync, readFileSync } from "node:fs";
import { isYouTubeShort, readChannel } from "../../src/lib/channel-feed";
import { caseTitle, type Video } from "../../src/lib/video-cases";
import matter from "gray-matter";
import { site } from "../../src/config/site";
import type { Work } from "../../src/lib/works";
import type { StoreUpdates } from "../../src/lib/store-links";
import { apple, matchStores, walker, youtube } from "../lib/ebook-sources";
import { ebookStore } from "../lib/ebook-store";

export const config = { schedule: "0 16 * * *" }; // 00:00 Asia/Taipei

async function read(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: "error" });
  if (!response.ok || Number(response.headers.get("content-length")) > 2_000_000) throw Error("HTTP " + response.status);
  const data = await response.text();
  if (data.length > 2_000_000) throw Error("Catalog too large");
  return data;
}

export default async function syncEbookStores(_request: Request, context: { deploy: { context: string } }) {
  const path = "src/content/works/";
  const books = readdirSync(path).filter(f => f.endsWith(".md")).sort()
    .map(f => matter(readFileSync(path + f, "utf8")).data as Work)
    .filter(book => book.status === "published");
  if (!books.length) throw Error("Missing published works");

  const store = ebookStore(context.deploy.context);
  const previous: StoreUpdates = await store.get("catalog", { type: "json" }) ?? {};
  // Preserve films and companion episodes after they leave the rolling YouTube feed.
  const channel = read(site.feeds.youtube);
  const archive = channel.then(async xml => {
    const saved: Video[] = await store.get("videos", { type: "json" }) ?? [];
    const videos = new Map(saved.map(v => [v.id, v]));
    const entries = [...readChannel(xml).values()].filter(v => caseTitle(v.title) || /^【(故事|解析)】/.test(v.title));
    const updates = await Promise.all(entries.map(async video => ({
      ...video, isShort: videos.get(video.id)?.isShort ?? await isYouTubeShort(video.id),
    })));
    for (const video of updates) videos.set(video.id, video);
    const next = [...videos.values()];
    if (JSON.stringify(next) !== JSON.stringify(saved)) await store.setJSON("videos", next);
  }).catch(error => console.warn("Video archive retained", error.message));
  const sources = {
    bookwalker: read("https://www.bookwalker.com.tw/search?v=1672").then(html => walker(html, site.founder)),
    apple: read("https://itunes.apple.com/search?country=tw&entity=ebook&limit=200&term=" + encodeURIComponent(site.founder))
      .then(json => apple(json, site.founder)),
    youtube: channel.then(youtube),
  };
  const results = await Promise.allSettled(Object.values(sources));
  const listings = results.flatMap((result, index) => {
    if (result.status === "fulfilled") return result.value;
    console.warn("Keeping previous links", Object.keys(sources)[index], result.reason?.message);
    return [];
  });
  await archive;
  const next = matchStores(books, listings, previous);
  if (JSON.stringify(next) !== JSON.stringify(previous)) await store.setJSON("catalog", next);
  console.log("Checked ebook listings", listings.length, "for", books.length, "books");
}
