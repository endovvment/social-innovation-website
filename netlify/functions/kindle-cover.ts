import { kindleAsinPattern } from "../../src/lib/kindle-cover";
import { kindleCoverStore } from "../lib/kindle-cover-store";

export default async function kindleCover(request: Request, context: { deploy: { context: string } }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const params = new URL(request.url).searchParams;
  const asin = params.get("asin") ?? "";
  const fallback = params.get("fallback") ?? "";
  const baseline = params.get("baseline");
  if (!kindleAsinPattern.test(asin) || !/^\/assets\/[\w-]+\.(?:webp|png|jpe?g)$/i.test(fallback) ||
      (baseline !== null && !/^[a-f0-9]{64}$/.test(baseline))) {
    return new Response(null, { status: 400 });
  }

  try {
    const store = kindleCoverStore(context.deploy.context);
    const etag = request.headers.get("if-none-match") ?? undefined;
    // When the publisher has just replaced the local cover, compare the stored Kindle revision before honoring the browser cache.
    const cover = await store.getWithMetadata(asin, { type: "arrayBuffer", etag: baseline ? undefined : etag });
    const hash = cover?.metadata?.hash;
    if (cover && (!baseline || (typeof hash === "string" && hash !== baseline))) {
      const headers = new Headers({ "Cache-Control": "public, max-age=0, must-revalidate", "Content-Type": "image/jpeg" });
      if (cover.etag) headers.set("ETag", cover.etag);
      if (!cover.data || (cover.etag && cover.etag === etag)) return new Response(null, { status: 304, headers });
      return new Response(request.method === "HEAD" ? null : cover.data, { headers });
    }
  } catch (error) {
    console.warn(`Kindle cover unavailable ${asin}`, error instanceof Error ? error.name : "Unknown error");
  }
  return new Response(null, { status: 302, headers: { Location: fallback, "Cache-Control": "no-store" } });
}
