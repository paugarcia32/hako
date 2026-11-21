import { AppError } from "@hako/errors";
import { assessPage, isGenericTitle } from "../assess/assess-page.js";
import type { FetchItem } from "../models/fetch-item.js";
import type { FetchedPage } from "../models/fetched-page.js";
import type { ItemFetcherDeps } from "../models/item-fetcher-deps.js";
import type { LimitedReason } from "../models/limited-reason.js";
import type { PageMedia } from "../models/page-media.js";
import type { StrategyName } from "../models/strategy-name.js";
import type { StrategyResult } from "../models/strategy-result.js";
import { siteAdapters } from "../sites/site-adapters.js";
import { findArchivedCopy } from "../strategies/find-archived-copy.js";
import { readPageByline } from "../strategies/read-byline.js";
import { readPageMedia, withPageMedia } from "../strategies/read-media.js";
import { pageImages, readMetadata } from "../strategies/read-metadata.js";
import { readOembed } from "../strategies/read-oembed.js";
import { readYoutubeTranscript } from "../strategies/read-youtube-transcript.js";

// The site blocks or limits Hako: other public routes may still work. Any other page error
// (gone, DNS, timeout, private address…) is about the page itself, so it's final.
const blockedStatuses = new Set([401, 403, 429]);

function isBlocked(err: unknown): boolean {
  if (!(err instanceof AppError)) return false;
  if (err.code === "fetch_rate_limited") return true;
  const status = err.publicDetails()?.httpStatus;
  return err.code === "fetch_http_4xx" && typeof status === "number" && blockedStatuses.has(status);
}

function isUseful(result: StrategyResult | undefined, url: string): result is StrategyResult {
  return result !== undefined && !isGenericTitle(result.title, url, result.siteName);
}

function score(result: StrategyResult, url: string): number {
  return (
    (isUseful(result, url) ? 2 : 0) + (result.description ? 1 : 0) + (result.wordCount > 0 ? 1 : 0)
  );
}

export function createItemFetcher(deps: ItemFetcherDeps): FetchItem {
  const sites = deps.sites ?? siteAdapters;

  return async (url, { archiveFallback, progress }) => {
    const tried: StrategyName[] = [];
    const partials: StrategyResult[] = [];
    let page: FetchedPage | undefined;
    let media: PageMedia = {};
    // The chosen result's image first, then what the other routes and the page itself found.
    const imageCandidates = (result: StrategyResult) => [
      ...new Set([
        ...[result, ...partials].flatMap((r) => (r.imageUrl ? [r.imageUrl] : [])),
        ...(page ? pageImages(page) : []),
      ]),
    ];
    const ok = (result: StrategyResult) => ({
      status: "ok" as const,
      result,
      tried,
      imageCandidates: imageCandidates(result),
    });

    // A failing optional route (an API down, rate limited) must not fail the fetch: move on.
    async function attempt(
      name: StrategyName,
      run: () => Promise<StrategyResult | undefined>,
    ): Promise<StrategyResult | undefined> {
      tried.push(name);
      try {
        const result = await run();
        if (result) partials.push(result);
        return result;
      } catch {
        return undefined;
      }
    }

    const parsed = new URL(url);
    const site = sites.find((adapter) => adapter.matches(parsed));
    if (site) {
      progress("trying_site");
      const result = await attempt(site.name, () => site.run(parsed, deps.fetchJson));
      if (isUseful(result, url)) return ok(result);
    }

    tried.push("page");
    progress("fetching_page");
    let reason: LimitedReason | undefined;
    try {
      page = await deps.fetchPage(url);
      progress("extracting_text");
      const article = await deps.extractArticle(page.html, page.url);
      media = { ...readPageMedia(page), ...readPageByline(page) };
      const transcript = await readYoutubeTranscript(page, deps.fetchApi, deps.logger);
      if (transcript) media.transcript = transcript;
      const result = withPageMedia({ ...article, via: "page" }, media);
      const assessment = assessPage(page.html, url, article);
      if (assessment.ok) return ok(result);
      reason = assessment.reason;
      partials.push(result);
    } catch (err) {
      if (!isBlocked(err)) throw err;
      return fallBack(err);
    }
    return fallBack(undefined);

    async function fallBack(pageError: unknown) {
      if (page) {
        const served = page;
        progress("reading_metadata");
        const oembed = await attempt("oembed", () => readOembed(served, deps.fetchJson));
        if (oembed && isUseful(oembed, url)) return ok(withPageMedia(oembed, media));
        const metadata = await attempt("metadata", async () => readMetadata(served));
        if (metadata && isUseful(metadata, url) && metadata.description) {
          return ok(withPageMedia(metadata, media));
        }
      }
      if (archiveFallback) {
        progress("trying_archive");
        const archived = await attempt("archive", async () => {
          const copyUrl = await findArchivedCopy(url, deps.fetchJson);
          if (!copyUrl) return undefined;
          const copy = await deps.fetchPage(copyUrl);
          const article = await deps.extractArticle(copy.html, url);
          return assessPage(copy.html, url, article).ok
            ? withPageMedia({ ...article, via: "archive" }, media)
            : undefined;
        });
        if (archived) return ok(archived);
      }
      // A blocked page stays a failure (plan 13's retries and error card) unless a route above worked.
      if (pageError !== undefined) throw pageError;
      const best = partials.toSorted((a, b) => score(b, url) - score(a, url))[0];
      if (!best) throw new Error("A fetched page always leaves a partial result");
      const result = withPageMedia(best, media);
      return {
        status: "limited" as const,
        reason: reason ?? "generic_page",
        result,
        tried,
        imageCandidates: imageCandidates(result),
      };
    }
  };
}
