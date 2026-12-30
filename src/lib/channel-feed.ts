import { XMLParser, XMLValidator } from "fast-xml-parser";
import { caseTitle, storySummary, videoIdPattern, type Video } from "./video-cases";

type XmlValue = string | Record<string, unknown> | undefined;
type FeedItem = Record<string, XmlValue>;
const parser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
  processEntities: false,
  isArray: (name) => name === "entry",
});

function text(value: XmlValue) {
  const content = typeof value === "string" ? value : value?.["#text"];
  const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  return typeof content === "string"
    ? content.trim().replace(/&(amp|lt|gt|quot|apos);/g, (_, key: string) => entities[key])
    : "";
}

export async function isYouTubeShort(id: string): Promise<boolean | undefined> {
  try {
    const response = await fetch(`https://www.youtube.com/shorts/${id}`, {
      method: "HEAD", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(3500),
    });
    if (response.status === 200) return true;
    if (response.status >= 300 && response.status < 400) return false;
  } catch { /* an unknown result can still be shown as a regular video */ }
}

export function readChannel(xml: string) {
  if (XMLValidator.validate(xml) !== true) throw new Error("Invalid YouTube feed");
  const data = parser.parse(xml) as { feed?: { entry?: FeedItem[] } };
  const entries = new Map<string, Video>();
  for (const entry of data.feed?.entry ?? []) {
    const id = text(entry["yt:videoId"]);
    const title = text(entry.title);
    const date = text(entry.published);
    if (videoIdPattern.test(id) && title && Number.isFinite(Date.parse(date))) {
      const group = entry["media:group"];
      const summary = caseTitle(title) && group && typeof group === "object"
        ? storySummary(text(group["media:description"] as XmlValue)) : undefined;
      entries.set(id, { id, title, date, summary });
    }
  }
  if (!entries.size) throw new Error("No usable videos in the YouTube feed");
  return entries;
}
