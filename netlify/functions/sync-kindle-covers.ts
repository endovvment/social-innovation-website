import { createHash } from "node:crypto";
import sharp from "sharp";
import { kindleAsinPattern } from "../../src/lib/kindle-cover";
import { kindleCoverStore } from "../lib/kindle-cover-store";

export const config = { schedule: "0 16 * * *" }; // Midnight in Taiwan.

export default async function syncKindleCovers(_request: Request, context: { site: { url: string }; deploy: { context: string } }) {
  const signal = AbortSignal.timeout(24_000);
  const catalog = await fetch(new URL("/api/kindle-covers", context.site.url), { signal });
  if (!catalog.ok) throw new Error(`Kindle cover catalog returned ${catalog.status}`);
  const asins: unknown = await catalog.json();
  if (!Array.isArray(asins) || !asins.every((id) => typeof id === "string" && kindleAsinPattern.test(id))) {
    throw new Error("Invalid Kindle cover catalog");
  }

  const store = kindleCoverStore(context.deploy.context);
  const maxBytes = 2_000_000;
  for (let start = 0; start < asins.length; start += 4) {
    const batch = asins.slice(start, start + 4);
    const results = await Promise.allSettled(batch.map(async (asin: string) => {
      const image = await fetch(`https://m.media-amazon.com/images/P/${asin}.01.LZZZZZZZ.jpg`, { signal });
      if (!image.ok || Number(image.headers.get("content-length")) > maxBytes) throw new Error(`Image response ${image.status}`);
      const data = await image.arrayBuffer();
      if (data.byteLength > maxBytes) throw new Error("Cover is too large");

      const cover = sharp(Buffer.from(data), { limitInputPixels: 4_000_000 });
      const { format, width, height } = await cover.metadata();
      if (format !== "jpeg" || !width || !height || width < 150 || height < 240 || width >= height) {
        throw new Error("Image does not match the expected cover format");
      }
      if ((await cover.stats()).entropy < 1.5) throw new Error("Image looks like a placeholder");

      const hash = createHash("sha256").update(Buffer.from(data)).digest("hex");
      const current = await store.getMetadata(asin);
      if (current?.metadata?.hash === hash) return;
      await store.set(asin, data, { metadata: { hash } });
      console.log(`Updated Kindle cover ${asin}`);
    }));
    results.forEach((result, index) => {
      if (result.status === "rejected") console.warn(`Retained Kindle cover ${batch[index]}`, result.reason instanceof Error ? result.reason.message : "Unknown error");
    });
    if (signal.aborted) break;
  }
}
