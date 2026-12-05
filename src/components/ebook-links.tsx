import type { EbookStore } from "@/lib/works";

export function EbookLinks({ stores, title }: { stores: EbookStore[]; title: string }) {
  return <div className="ebook-links">
    {stores.map(({ label, url }, index) => <a key={url} className={`button ${index === 0 ? "button-ink" : "button-border"}`}
      href={url} target="_blank" rel="noopener noreferrer" aria-label={`《${title}》${label}`}>{label}</a>)}
  </div>;
}
