// What was saved may try to give the agent orders, so it can't close the envelope either.
export function savedContent(text: string): string {
  return `<saved-content>\n${text.replace(/<(?=\s*\/?\s*saved-content)/gi, "&lt;")}\n</saved-content>`;
}

export function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function fieldLines(fields: [string, string | undefined][]): string {
  return fields.flatMap(([name, value]) => (value ? `${name}: ${oneLine(value)}` : [])).join("\n");
}
