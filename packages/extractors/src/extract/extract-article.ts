import { ExternalError } from "@hako/errors";
import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";
import type { ExtractArticle } from "../models/extract-article.js";
import type { ExtractedArticle } from "../models/extracted-article.js";

function text(value: string | undefined): string | undefined {
  const trimmed = value?.replace(/\s+/g, " ").trim();
  return trimmed ? trimmed : undefined;
}

function absoluteHttpUrl(value: string | undefined, base: string): string | undefined {
  const raw = value?.trim();
  if (!raw || !URL.canParse(raw, base)) return undefined;
  const url = new URL(raw, base);
  return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : undefined;
}

function parseDocument(html: string, url: string) {
  const { document } = parseHTML(html);
  // Same polyfills as Defuddle's own linkedom adapter: it reads these DOM APIs.
  Object.assign(document, { styleSheets: [], URL: url });
  if (document.defaultView && !document.defaultView.getComputedStyle) {
    Object.assign(document.defaultView, { getComputedStyle: () => ({ display: "" }) });
  }
  return document;
}

export const extractArticle: ExtractArticle = async (html, url) => {
  // useAsync off: some Defuddle extractors call third-party APIs, and fetchPage must stay
  // the only code that touches the network.
  const result = await Defuddle(parseDocument(html, url), url, {
    markdown: true,
    useAsync: false,
  });
  const contentMd = result.content.trim();
  const title = text(result.title);
  if (!title && !contentMd) {
    throw new ExternalError(
      "extract_empty",
      "Nothing could be extracted from the page",
      { url },
      {
        retryable: false,
      },
    );
  }

  const article: ExtractedArticle = { contentMd, wordCount: contentMd ? result.wordCount : 0 };
  const fields = {
    title,
    description: text(result.description),
    siteName: text(result.site),
    faviconUrl: absoluteHttpUrl(result.favicon, url),
    imageUrl: absoluteHttpUrl(result.image, url),
    lang: text(result.language),
  };
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) Object.assign(article, { [key]: value });
  }
  return article;
};
