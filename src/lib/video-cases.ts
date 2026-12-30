import type { Work } from "./works";

export type Video = { id: string; title: string; date?: string; isShort?: boolean; summary?: string };
export const videoIdPattern = /^[\w-]{11}$/;

export function caseTitle(raw: string) {
  const match = raw.normalize("NFKC").trim().match(/^地球案件編號\s*(\d{1,4})(?!\d)\s*號?\s*[-—–:|·－]+\s*(.+)$/u);
  if (!match || !Number(match[1])) return;
  const title = match[2].split(/[|]/)[0].replace(/(?<=\p{Script=Han}|[?!》])\s+[a-zA-Z].*$/u, "").trim()
    .replace(/^《(.+)》$/u, "$1").replace(/\?$/u, "？");
  if (!title || /#shorts?\b|預告片|【解析】|【故事】/iu.test(raw)) return;
  return { caseNo: match[1].padStart(4, "0"), title };
}

export function storySummary(description: string) {
  const lines = description.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (/^(?:🎬\s*)?《.+》$/u.test(lines[0] ?? "")) lines.shift();
  const stop = lines.findIndex(line => /https?:\/\/|^#|謝謝你的喜歡|歡迎訂閱|合作信箱/i.test(line));
  return lines.slice(0, stop < 0 ? 4 : Math.min(stop, 4)).join("\n").slice(0, 600);
}

// Local editions take precedence over inferred cases. Only numbered films create pages.
export function archiveWorks(local: Work[], videos: Video[]) {
  const cases = new Map(local.map(work => [work.caseNo, work]));
  const assigned = new Set(local.flatMap(work => [work.youtubeId, ...(work.youtubeExtra ?? []).map(v => v.id)]));
  for (const video of videos) {
    if (video.isShort || !videoIdPattern.test(video.id) || assigned.has(video.id)) continue;
    const parsed = caseTitle(video.title);
    if (!parsed || cases.has(parsed.caseNo)) continue;
    const { caseNo, title } = parsed;
    const lines = video.summary?.split("\n").filter(Boolean) ?? [];
    const headline = lines.length > 1 && lines[0].length <= 54 ? lines.shift() : undefined;
    cases.set(caseNo, {
      caseNo, title, slug: "case-" + caseNo, status: "in-production",
      topics: ["影音繪本"], tagline: headline || "新創會社原創影音繪本",
      synopsis: lines.join("\n"), issueNote: "", youtubeId: video.id, publishedAt: video.date,
      cover: "https://i.ytimg.com/vi/" + video.id + "/hqdefault.jpg",
    });
  }
  return [...cases.values()].sort((a, b) => a.caseNo.localeCompare(b.caseNo));
}
