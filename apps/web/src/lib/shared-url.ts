import type { SharePageSearch } from "../models/share-page-search.js";

const urlCandidate = /https?:\/\/[^\s<>"]+/gi;
const trailingPunctuation = /[.,;:!?'’”»…]+$/;

function count(text: string, char: string): number {
  return text.split(char).length - 1;
}

function trimUrlEnd(candidate: string): string {
  let url = candidate;
  for (;;) {
    const trimmed = url.replace(trailingPunctuation, "");
    const unbalancedClose =
      (trimmed.endsWith(")") && count(trimmed, ")") > count(trimmed, "(")) ||
      (trimmed.endsWith("]") && count(trimmed, "]") > count(trimmed, "["));
    const next = unbalancedClose ? trimmed.slice(0, -1) : trimmed;
    if (next === url) return url;
    url = next;
  }
}

function isWebUrl(text: string): boolean {
  try {
    const { protocol } = new URL(text);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function firstUrlIn(text: string): string | undefined {
  for (const [match] of text.matchAll(urlCandidate)) {
    const url = trimUrlEnd(match);
    if (isWebUrl(url)) return url;
  }
  return undefined;
}

// Many Android apps leave `url` empty and put the link inside `text` ("Look at this https://…").
export function sharedUrl({ url, text, title }: SharePageSearch): string | undefined {
  for (const field of [url, text, title]) {
    const found = field ? firstUrlIn(field) : undefined;
    if (found) return found;
  }
  return undefined;
}
