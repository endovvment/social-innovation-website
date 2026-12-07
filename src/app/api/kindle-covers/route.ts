import { kindleAsin } from "@/lib/kindle-cover";
import { getEbookStores, getWorks } from "@/lib/works";

export const dynamic = "force-static";

export function GET() {
  const ids = getWorks().flatMap((work) => {
    if (!work.ebookCover) return [];
    const asin = kindleAsin(getEbookStores(work).map(({ url }) => url));
    return asin ? [asin] : [];
  });
  return Response.json([...new Set(ids)]);
}
