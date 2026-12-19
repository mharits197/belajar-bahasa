const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"]);
const ID = /^[\w-]{11}$/;

export function youtubeId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  if (!HOSTS.has(parsed.hostname)) return null;

  const candidates: string[] = [];
  if (parsed.hostname === "youtu.be") {
    candidates.push(parsed.pathname.slice(1).split("/")[0]);
  } else {
    const fromQuery = parsed.searchParams.get("v");
    if (fromQuery) candidates.push(fromQuery);
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (["shorts", "embed", "live", "v"].includes(segments[0] ?? "") && segments[1]) {
      candidates.push(segments[1]);
    }
  }

  return candidates.find((id) => ID.test(id)) ?? null;
}
