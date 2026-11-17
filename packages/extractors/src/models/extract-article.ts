import type { ExtractedArticle } from "./extracted-article.js";

export type ExtractArticle = (html: string, url: string) => Promise<ExtractedArticle>;
