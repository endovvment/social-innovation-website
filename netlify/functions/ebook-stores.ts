import { ebookStore } from "../lib/ebook-store";

export default async function ebookStores(request: Request, context: { deploy: { context: string } }) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const data = await ebookStore(context.deploy.context).get("catalog", { type: "json" });
  return Response.json(data ?? {}, { headers: {
    "Cache-Control": "public, max-age=300",
    "Netlify-CDN-Cache-Control": "public, durable, s-maxage=600",
  } });
}
