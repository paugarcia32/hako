const pattern =
  /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/;

// "PT1H2M3S" -> 3723. Undefined when it isn't a duration or is zero (live streams say PT0S).
export function parseIsoDuration(value: string): number | undefined {
  const match = pattern.exec(value.trim().toUpperCase());
  if (!match || match[0] === "P" || match[0].endsWith("T")) return undefined;
  const [days = 0, hours = 0, minutes = 0, seconds = 0] = match
    .slice(1)
    .map((part) => Number(part ?? 0));
  const total = Math.round(days * 86400 + hours * 3600 + minutes * 60 + seconds);
  return total > 0 ? total : undefined;
}
