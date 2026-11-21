import { parseHTML } from "linkedom";

export function parseDocument(html: string, url: string) {
  const { document } = parseHTML(html);
  // Same polyfills as Defuddle's own linkedom adapter: it reads these DOM APIs.
  Object.assign(document, { styleSheets: [], URL: url });
  if (document.defaultView && !document.defaultView.getComputedStyle) {
    Object.assign(document.defaultView, { getComputedStyle: () => ({ display: "" }) });
  }
  return document;
}
