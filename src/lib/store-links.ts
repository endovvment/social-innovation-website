import type { EbookStore } from "./works";

export type StoreUpdates = Record<string, EbookStore[]>;

// Accept product links only. Do not put arbitrary feed URLs into purchase buttons.
const stores: [string, RegExp][] = [
  ["Pubu", /^https:\/\/www\.pubu\.com\.tw\/ebook\/\d+$/],
  ["Kindle", /^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}$/],
  ["BOOK☆WALKER", /^https:\/\/www\.bookwalker\.com\.tw\/product\/\d+$/],
  ["Apple Books", /^https:\/\/books\.apple\.com\/tw\/book\/(?:[^/?#]+\/)?id\d+$/],
  ["Readmoo", /^https:\/\/readmoo\.com\/book\/\d+$/],
  ["博客來", /^https:\/\/www\.books\.com\.tw\/products\/[A-Za-z0-9]+$/],
  ["Kobo", /^https:\/\/www\.kobo\.com\/tw\/(?:zh|en)\/ebook\/[^/?#]+$/],
  ["Google Play", /^https:\/\/play\.google\.com\/store\/books\/details\?id=[\w-]+$/],
  ["HyRead", /^https:\/\/ebook\.hyread\.com\.tw\/bookDetail\.jsp\?id=\d+$/],
];

export function productLink(raw: string): EbookStore | undefined {
  let link: URL;
  try { link = new URL(raw); } catch { return; }
  if (link.username || link.password) return;
  const id = link.searchParams.get("id");
  let url = link.origin + link.pathname.replace(/\/$/, "");
  if (link.hostname === "play.google.com" || link.hostname === "ebook.hyread.com.tw") {
    url += "?id=" + encodeURIComponent(id ?? "");
  }
  if (link.origin === "https://www.amazon.com") {
    const asin = link.pathname.match(/\/dp\/([A-Z0-9]{10})(?:\/|$)/)?.[1];
    if (asin) url = link.origin + "/dp/" + asin;
  }
  const name = stores.find(([, pattern]) => pattern.test(url))?.[0];
  if (name) return { label: "前往 " + name + " 購買", url };
}

export function mergeLinks(original: EbookStore[], additions: EbookStore[] = []) {
  const result = [...original];
  for (const item of additions) {
    const safe = productLink(item.url);
    if (safe && !result.some(({ url, label }) => label === safe.label || url === safe.url)) result.push(safe);
  }
  return result;
}
