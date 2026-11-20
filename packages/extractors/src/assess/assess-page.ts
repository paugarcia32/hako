import type { ExtractedArticle } from "../models/extracted-article.js";
import type { PageAssessment } from "../models/page-assessment.js";

// Below this many words, a page with a placeholder title and no description has nothing to read.
const almostNoWords = 20;

const challengeMarkers = [
  /js_challenge/i,
  /name=["']solution["']/i,
  /cf-chl/i,
  /\/cdn-cgi\/challenge-platform/i,
  /<title>\s*just a moment/i,
  /blocked by network security/i,
];

const loginTitle = /^(log ?in|sign ?in)\b/i;

function hostLabels(url: string): string[] {
  if (!URL.canParse(url)) return [];
  const host = new URL(url).hostname.replace(/^www\./, "");
  return [host, host.split(".")[0] ?? host];
}

// A title that only names the site ("Reddit", "reddit.com") says nothing about the page,
// unless the page is the site's homepage.
export function isGenericTitle(title: string | undefined, url: string, siteName?: string): boolean {
  if (!title) return true;
  if (URL.canParse(url) && new URL(url).pathname === "/") return false;
  const normalized = title.trim().toLowerCase();
  const names = [...hostLabels(url), siteName].filter((name) => name !== undefined);
  return names.some((name) => name.toLowerCase() === normalized);
}

export function assessPage(html: string, url: string, article: ExtractedArticle): PageAssessment {
  if (challengeMarkers.some((marker) => marker.test(html))) {
    return { ok: false, reason: "challenge_page" };
  }
  const empty = !article.description && article.wordCount < almostNoWords;
  if (!empty) return { ok: true };
  if (article.title && loginTitle.test(article.title)) return { ok: false, reason: "login_wall" };
  if (isGenericTitle(article.title, url, article.siteName)) {
    return { ok: false, reason: "generic_page" };
  }
  return { ok: true };
}
