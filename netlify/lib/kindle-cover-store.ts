import { getStore } from "@netlify/blobs";

export function kindleCoverStore(context: string) {
  return getStore({
    name: context === "production" ? "kindle-covers" : "kindle-covers-preview",
    consistency: "strong",
  });
}
