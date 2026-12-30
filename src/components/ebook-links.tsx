"use client";

import { useEffect, useState } from "react";
import { mergeLinks, type StoreUpdates } from "@/lib/store-links";
import type { EbookStore } from "@/lib/works";

let cached: { expires: number; request: Promise<StoreUpdates> } | undefined;

function updates() {
  if (!cached || Date.now() >= cached.expires) {
    const request = fetch("/.netlify/functions/ebook-stores")
      .then(res => res.ok ? res.json() : {}).catch(() => ({}));
    cached = { expires: Date.now() + 300_000, request };
  }
  return cached.request;
}

export function EbookLinks({ stores, title, caseNo }: { stores: EbookStore[]; title: string; caseNo: string }) {
  const [extra, setExtra] = useState<StoreUpdates>({});
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_STORE_SYNC === "true") void updates().then(setExtra);
  }, []);
  const additions = extra?.[caseNo + ":" + title];
  const links = Array.isArray(additions) ? mergeLinks(stores, additions) : stores;
  if (!links.length) return <span className="edition-status">籌備中</span>;
  return <div className="ebook-links">
    {links.map(({ label, url }, index) => <a key={url} className={`button ${index === 0 ? "button-ink" : "button-border"}`}
      href={url} target="_blank" rel="noopener noreferrer" aria-label={`《${title}》${label}`}>{label}</a>)}
  </div>;
}
