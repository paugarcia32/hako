const hosts = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);
const idPattern = /^[\w-]{11}$/;
const idPrefixes = new Set(["shorts", "embed", "live", "v"]);

export function youtubeIdOf(url: string | undefined): string | undefined {
  if (!url || !URL.canParse(url)) return undefined;
  const parsed = new URL(url);
  let id: string | null | undefined;
  if (parsed.hostname === "youtu.be") {
    id = parsed.pathname.split("/")[1];
  } else if (hosts.has(parsed.hostname)) {
    const [, first, second] = parsed.pathname.split("/");
    if (first === "watch") id = parsed.searchParams.get("v");
    else if (first && idPrefixes.has(first)) id = second;
  }
  return id && idPattern.test(id) ? id : undefined;
}
