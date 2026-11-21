const timestamp = /(?<![\w:[])(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?![\w:])/g;
const hashPrefix = "#t=";

function toSeconds(
  hours: string | undefined,
  minutes: string,
  seconds: string,
): number | undefined {
  const h = hours === undefined ? 0 : Number(hours);
  const m = Number(minutes);
  const s = Number(seconds);
  if (s > 59 || (hours !== undefined && m > 59)) return undefined;
  return h * 3600 + m * 60 + s;
}

// "12:40" and "1:02:03" in a note become links to `#t=<seconds>`, which the reader turns into
// seek buttons.
export function linkTimestamps(markdown: string): string {
  return markdown.replace(
    timestamp,
    (match, hours: string | undefined, minutes: string, seconds: string) => {
      const total = toSeconds(hours, minutes, seconds);
      return total === undefined ? match : `[${match}](${hashPrefix}${total})`;
    },
  );
}

export function secondsOfTimestampLink(href: string | undefined): number | undefined {
  if (!href?.startsWith(hashPrefix)) return undefined;
  const seconds = Number(href.slice(hashPrefix.length));
  return Number.isFinite(seconds) ? seconds : undefined;
}
