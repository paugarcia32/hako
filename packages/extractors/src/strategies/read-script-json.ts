// Reads the object a page script assigns to a global (`var ytInitialData = {...};`).
export function readScriptJson(html: string, name: string): unknown {
  const start = new RegExp(`${name}(?:"\\])?\\s*=\\s*\\{`).exec(html);
  if (!start) return undefined;
  const begin = start.index + start[0].length - 1;
  let depth = 0;
  let inString = false;
  for (let i = begin; i < html.length; i++) {
    const char = html[i];
    if (inString) {
      if (char === "\\") i++;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) {
      try {
        const parsed: unknown = JSON.parse(html.slice(begin, i + 1));
        return parsed;
      } catch {
        // A script we cannot parse is the same as a script that is not there.
        return undefined;
      }
    }
  }
  return undefined;
}
