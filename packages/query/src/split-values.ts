function unquote(text: string): string {
  return text.replaceAll('"', "").trim();
}

function uniqueBy(values: string[], key: (value: string) => string): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const k = key(value);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// Commas inside quotes belong to the value; empty values from stray commas are dropped.
export function splitValues(raw: string): string[] {
  const parts: string[] = [];
  let current = "";
  let quoted = false;
  for (const char of raw) {
    if (char === '"') quoted = !quoted;
    if (char === "," && !quoted) {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  parts.push(current);
  const values = parts.map(unquote).filter((v) => v.length > 0);
  return uniqueBy(values, (v) => v.toLowerCase());
}
