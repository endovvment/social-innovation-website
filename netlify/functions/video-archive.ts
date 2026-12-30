import { ebookStore } from "../lib/ebook-store";

export default async function videoArchive(request: Request, context: { deploy: { context: string } }) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const videos = await ebookStore(context.deploy.context).get("videos", { type: "json" });
  return Response.json(videos ?? [], { headers: { "Cache-Control": "public, max-age=300" } });
}
