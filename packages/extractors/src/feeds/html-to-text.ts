import { parseHTML } from "linkedom";

const summaryLength = 500;

// Feed HTML is never stored: it becomes plain text, which is also safe markdown.
export function htmlToText(html: string | undefined): string | undefined {
  if (!html?.trim()) return undefined;
  const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`);
  for (const node of document.querySelectorAll("script, style, iframe, noscript, template")) {
    node.remove();
  }
  for (const block of document.querySelectorAll("p, div, li, br, h1, h2, h3, h4, h5, h6")) {
    block.after(" ");
  }
  const text = (document.body?.textContent ?? "").replace(/\s+/g, " ").trim();
  return text || undefined;
}

export function toSummary(html: string | undefined): string | undefined {
  const text = htmlToText(html);
  if (!text || text.length <= summaryLength) return text;
  const cut = text.slice(0, summaryLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > summaryLength * 0.8 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
