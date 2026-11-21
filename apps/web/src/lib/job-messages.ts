import type { JobError, JobsSummary } from "@hako/schemas";
import type { JobErrorBuilder } from "../models/job-error-builder.js";
import type { JobErrorText } from "../models/job-error-text.js";

const httpStatusNames: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  402: "Payment Required",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  406: "Not Acceptable",
  408: "Request Timeout",
  410: "Gone",
  429: "Too Many Requests",
  451: "Unavailable For Legal Reasons",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
  504: "Gateway Timeout",
};

const stepTexts: Record<string, string> = {
  trying_site: "Asking the site",
  fetching_page: "Fetching page",
  extracting_text: "Extracting text",
  reading_metadata: "Reading the page's metadata",
  trying_archive: "Looking in the Wayback Machine",
  ocr_page: "Reading the scanned pages",
  "import.read": "Reading file",
  "import.items": "Adding items",
  "export.items": "Writing items",
  "export.files": "Copying files",
};

const strategyLabels: Record<string, string> = {
  page: "the page",
  reddit: "Reddit's embed",
  hacker_news: "the Hacker News API",
  github: "GitHub's API",
  x: "X's embed",
  oembed: "oEmbed",
  metadata: "the page's metadata",
  archive: "the Wayback Machine",
};

const limitedLines: Record<string, (site: string) => JobErrorText> = {
  generic_page: (site) => ({
    line: "The site only showed a generic page",
    explanation: `${site} only showed a generic page, so Hako has the link but not the content.`,
  }),
  login_wall: (site) => ({
    line: "The site asks to log in first",
    explanation: `${site} asks to log in before showing the content, so Hako has the link but not the content.`,
  }),
  challenge_page: (site) => ({
    line: "The site asked for a browser check",
    explanation: `${site} asked for a browser check, so Hako has the link but not the content.`,
  }),
};

export function strategyLabel(name: string): string {
  return strategyLabels[name] ?? name.replaceAll("_", " ");
}

// For items whose fetch worked but only got a generic page (`fetchStatus = limited`).
export function limitedText(reason: string | undefined, url: string | undefined): JobErrorText {
  const site = url && URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : "The site";
  const text = (reason && limitedLines[reason]) ?? limitedLines.generic_page;
  return text ? text(site) : fallback;
}

const typeLabels: Record<string, { verb: string; one: string; many: string }> = {
  fetch_item: { verb: "Fetching", one: "item", many: "items" },
  process_file: { verb: "Reading", one: "file", many: "files" },
  ocr_file: { verb: "Reading the text of", one: "file", many: "files" },
};

const fallback: JobErrorText = {
  line: "Something went wrong",
  explanation: "Something went wrong while doing this. Retrying may help.",
};

function text(details: JobError["details"], key: string): string | undefined {
  const value = details?.[key];
  return typeof value === "string" ? value : undefined;
}

function number(details: JobError["details"], key: string): number | undefined {
  const value = details?.[key];
  return typeof value === "number" ? value : undefined;
}

export function httpStatusText(status: number): string {
  const name = httpStatusNames[status];
  return name ? `${status} ${name}` : `HTTP ${status}`;
}

function httpError(error: JobError): JobErrorText {
  const status = number(error.details, "httpStatus");
  const host = text(error.details, "host") ?? "The site";
  const response = status === undefined ? undefined : httpStatusText(status);
  const answered = response ? `${host} answered ${response}.` : `${host} refused the page.`;
  if (status === 401 || status === 403) {
    return {
      line: `${response} · the site blocked the fetch`,
      explanation: `${answered} The site blocks automated readers, so Hako has the link but not the text.`,
      response,
    };
  }
  if (status === 404 || status === 410) {
    return {
      line: `${response} · the page is gone`,
      explanation: `${answered} The page may have moved or been removed.`,
      response,
    };
  }
  return {
    line: response ? `${response} · the site refused the page` : "The site refused the page",
    explanation: `${answered} It may need a login.`,
    ...(response && { response }),
  };
}

const jobErrorBuilders = new Map<string, JobErrorBuilder>([
  ["fetch_http_4xx", ({ error }) => httpError(error)],
  [
    "fetch_http_5xx",
    ({ status, site }) => {
      const response = status === undefined ? undefined : httpStatusText(status);
      return {
        line: response ? `${response} · the site had an error` : "The site had an error",
        explanation: `${site} had an error${response ? ` (${response})` : ""}. This is often temporary, so retrying later may work.`,
        ...(response && { response }),
      };
    },
  ],
  [
    "fetch_rate_limited",
    ({ site }) => ({
      line: "429 Too Many Requests · the site is limiting requests",
      explanation: `${site} is limiting requests. Try again later.`,
      response: httpStatusText(429),
    }),
  ],
  [
    "fetch_dns",
    ({ host }) => ({
      line: host ? `DNS lookup failed for ${host}` : "DNS lookup failed",
      explanation: `Hako couldn't find the address of ${host ?? "the site"}. Check the URL, or that the name resolves from the server.`,
    }),
  ],
  [
    "fetch_network",
    ({ host, site }) => ({
      line: host ? `Couldn't reach ${host}` : "Couldn't reach the site",
      explanation: `${site} could not be reached. It may be down or refusing connections.`,
    }),
  ],
  [
    "fetch_timeout",
    ({ error, site }) => {
      const ms = number(error.details, "timeoutMs");
      const after = ms === undefined ? "" : ` after ${Math.round(ms / 1000)} s`;
      return {
        line: `Timed out${after}`,
        explanation: `${site} didn't answer${ms === undefined ? " in time" : ` within ${Math.round(ms / 1000)} seconds`}.`,
      };
    },
  ],
  [
    "fetch_blocked",
    () => ({
      line: "Private address · Hako won't fetch it",
      explanation: "This address points to a private network, so Hako won't fetch it.",
    }),
  ],
  [
    "fetch_too_large",
    () => ({
      line: "The page is too large",
      explanation: "The page is larger than Hako saves.",
    }),
  ],
  [
    "fetch_too_many_redirects",
    () => ({
      line: "Too many redirects",
      explanation: "The page redirects too many times, so Hako gave up.",
    }),
  ],
  [
    "fetch_unsupported_type",
    () => ({
      line: "Unsupported file type",
      explanation: "Hako can't read this kind of file yet, so it keeps the link only.",
    }),
  ],
  [
    "file_exists",
    () => ({
      line: "This file is already in Hako",
      explanation:
        "The address serves a file that is already saved as an item, so Hako kept that one.",
    }),
  ],
  [
    "file_unreadable",
    () => ({
      line: "The file could not be read",
      explanation: "Hako could not read this file. It may be damaged or missing from disk.",
    }),
  ],
  [
    "file_unsupported",
    () => ({
      line: "Unsupported file type",
      explanation: "Hako can't read this kind of file.",
    }),
  ],
  [
    "pdf_too_many_pages",
    ({ error }) => {
      const pages = number(error.details, "pages");
      const maxPages = number(error.details, "maxPages");
      return {
        line: pages === undefined ? "The PDF has too many pages" : `The PDF has ${pages} pages`,
        explanation: `The PDF has more pages than Hako reads${maxPages === undefined ? "" : ` (up to ${maxPages})`}, so it keeps the file only.`,
      };
    },
  ],
  [
    "pdf_timeout",
    () => ({
      line: "Reading the PDF took too long",
      explanation: "Hako gave up reading this PDF because it took too long. Retrying may help.",
    }),
  ],
  [
    "extract_empty",
    () => ({
      line: "Nothing readable on the page",
      explanation: "The page loaded, but Hako found nothing to read on it.",
    }),
  ],
]);

export function jobErrorText(error: JobError | undefined): JobErrorText {
  if (!error) return fallback;
  const build = jobErrorBuilders.get(error.code);
  if (!build) return fallback;
  return build({
    error,
    host: text(error.details, "host"),
    status: number(error.details, "httpStatus"),
    site: text(error.details, "host") ?? "The site",
  });
}

export function jobStepText(step: string | undefined): string {
  return (step && stepTexts[step]) ?? "Working";
}

// "Fetching 4 items…", or "Working on 6 jobs…" when several types are active.
export function activityLabel(summary: JobsSummary): string | undefined {
  const active = Object.entries(summary.byType).filter(([, counts]) => counts.active > 0);
  const total = active.reduce((sum, [, counts]) => sum + counts.active, 0);
  if (total === 0) return undefined;
  const [only] = active;
  const label = only && active.length === 1 ? typeLabels[only[0]] : undefined;
  if (!label) return `Working on ${total} ${total === 1 ? "job" : "jobs"}…`;
  return `${label.verb} ${total} ${total === 1 ? label.one : label.many}…`;
}

export function jobTypeLabel(type: string): string {
  if (type === "fetch_item") return "Fetch page";
  if (type === "process_file") return "Read file";
  if (type === "ocr_file") return "Read scanned text";
  if (type === "read_import") return "Reading bookmarks file";
  if (type === "run_import") return "Importing bookmarks";
  if (type === "run_export") return "Exporting library";
  return type.replaceAll("_", " ");
}
