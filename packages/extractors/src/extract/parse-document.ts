import { parseHTML } from "linkedom";

export function parseDocument(html: string, url: string) {
  const { document } = parseHTML(html);
  Object.assign(document, { styleSheets: [], URL: url });
  if (document.defaultView && !document.defaultView.getComputedStyle) {
    Object.assign(document.defaultView, { getComputedStyle: () => ({ display: "" }) });
  }
  return document;
}
