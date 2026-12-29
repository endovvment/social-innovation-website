import { XMLParser } from "fast-xml-parser";
import { productLink, type StoreUpdates } from "../../src/lib/store-links";
import type { Work } from "../../src/lib/works";

type Book = Pick<Work, "caseNo" | "title" | "youtubeId">;
type Listing = { title: string; url: string; video?: string };
const normalize = (value: string) => value.normalize("NFKC").replace(/\s+/g, "");

export function walker(html: string, author: string): Listing[] {
  if (html.match(/<title>\s*([^|<]+)\|個人作者/)?.[1]?.trim() !== author) throw Error("Unexpected author page");
  const items: Listing[] = [];
  for (const [tag] of html.matchAll(/<a\s[^>]*>/gi)) {
    const url = tag.match(/\shref="(https:\/\/www\.bookwalker\.com\.tw\/product\/\d+)"/)?.[1];
    const title = tag.match(/\stitle="([^"]+)"/)?.[1];
    if (url && title) items.push({ title, url });
  }
  if (!items.length) throw Error("No BOOK WALKER listings");
  return items;
}

export function apple(json: string, author: string): Listing[] {
  const data = JSON.parse(json) as { results: { artistName: string; trackName: string; trackViewUrl: string }[] };
  return data.results.filter(row => row.artistName === author && row.trackName && row.trackViewUrl)
    .map(row => ({ title: row.trackName, url: row.trackViewUrl }));
}

// Only the creator's own video for each case can supply additional storefronts.
export function youtube(xml: string): Listing[] {
  const parser = new XMLParser({ parseTagValue: false, processEntities: false, isArray: n => n === "entry" });
  const feed = parser.parse(xml).feed;
  const items: Listing[] = [];
  for (const entry of feed.entry ?? []) {
    const description = entry["media:group"]?.["media:description"];
    if (!entry["yt:videoId"] || typeof description !== "string") continue;
    for (const [url] of description.matchAll(/https:\/\/[^\s<>"，。、）】]+/gu)) {
      items.push({ title: entry.title, video: entry["yt:videoId"], url: url.replace(/&amp;/g, "&") });
    }
  }
  return items;
}

export function matchStores(books: Book[], listings: Listing[], previous: StoreUpdates): StoreUpdates {
  const next: StoreUpdates = {};
  for (const book of books) {
    const key = book.caseNo + ":" + book.title;
    const candidates = new Map<string, Set<string>>();
    for (const listing of listings) {
      if (listing.video ? listing.video !== book.youtubeId : normalize(listing.title) !== normalize(book.title)) continue;
      const link = productLink(listing.url);
      if (!link) continue;
      const urls = candidates.get(link.label) ?? new Set<string>();
      urls.add(link.url);
      candidates.set(link.label, urls);
    }
    const saved = new Map((previous[key] ?? []).map(link => [link.label, link]));
    for (const [label, urls] of candidates) {
      if (urls.size === 1) saved.set(label, { label, url: [...urls][0] });
    }
    if (saved.size) next[key] = [...saved.values()];
  }
  return next;
}
