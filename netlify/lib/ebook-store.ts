import { getStore } from "@netlify/blobs";

export function ebookStore(context: string) {
  return getStore({
    name: context === "production" ? "ebook-stores" : "ebook-stores-preview",
    consistency: "strong",
  });
}
