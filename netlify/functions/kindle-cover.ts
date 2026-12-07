import { kindleAsinPattern } from "../../src/lib/kindle-cover";
import { kindleCoverStore } from "../lib/kindle-cover-store";

export default async function kindleCover(request: Request, context: { deploy: { context: string } }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const params = new URL(request.url).searchParams;
  const asin = params.get("asin") ?? "";
  const fallback = params.get("fallback") ?? "";
  if (!kindleAsinPattern.test(asin) || !/^\/assets\/[\w-]+\.(?:webp|png|jpe?g)$/i.test(fallback)) {
    return new Response(null, { status: 400 });
  }

  try {
    const store = kindleCoverStore(context.deploy.context);
    const cover = await store.getWithMetadata(asin, { type: "arrayBuffer", etag: request.headers.get("if-none-match") ?? undefined });
    if (cover) {
      const headers = new Headers({ "Cache-Control": "public, max-age=0, must-revalidate", "Content-Type": "image/jpeg" });
      if (cover.etag) headers.set("ETag", cover.etag);
      if (!cover.data) return new Response(null, { status: 304, headers });
      return new Response(request.method === "HEAD" ? null : cover.data, { headers });
    }
  } catch (error) {
    console.warn(`Kindle cover unavailable ${asin}`, error instanceof Error ? error.name : "Unknown error");
  }
  return new Response(null, { status: 302, headers: { Location: fallback, "Cache-Control": "no-store" } });
}
