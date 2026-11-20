import type { JobError, JobsSummary } from "@hako/schemas";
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
export function limitedText(reason: string | undefined, url: string): JobErrorText {
  const site = URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : "The site";
  const text = (reason && limitedLines[reason]) ?? limitedLines.generic_page;
  return text ? text(site) : fallback;
}

const typeLabels: Record<string, { verb: string; one: string; many: string }> = {
  fetch_item: { verb: "Fetching", one: "item", many: "items" },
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

export function jobErrorText(error: JobError | undefined): JobErrorText {
  if (!error) return fallback;
  const host = text(error.details, "host");
  const status = number(error.details, "httpStatus");
  const site = host ?? "The site";
  switch (error.code) {
    case "fetch_http_4xx":
      return httpError(error);
    case "fetch_http_5xx": {
      const response = status === undefined ? undefined : httpStatusText(status);
      return {
        line: response ? `${response} · the site had an error` : "The site had an error",
        explanation: `${site} had an error${response ? ` (${response})` : ""}. This is often temporary, so retrying later may work.`,
        ...(response && { response }),
      };
    }
    case "fetch_rate_limited":
      return {
        line: "429 Too Many Requests · the site is limiting requests",
        explanation: `${site} is limiting requests. Try again later.`,
        response: httpStatusText(429),
      };
    case "fetch_dns":
      return {
        line: host ? `DNS lookup failed for ${host}` : "DNS lookup failed",
        explanation: `Hako couldn't find the address of ${host ?? "the site"}. Check the URL, or that the name resolves from the server.`,
      };
    case "fetch_network":
      return {
        line: host ? `Couldn't reach ${host}` : "Couldn't reach the site",
        explanation: `${site} could not be reached. It may be down or refusing connections.`,
      };
    case "fetch_timeout": {
      const ms = number(error.details, "timeoutMs");
      const after = ms === undefined ? "" : ` after ${Math.round(ms / 1000)} s`;
      return {
        line: `Timed out${after}`,
        explanation: `${site} didn't answer${ms === undefined ? " in time" : ` within ${Math.round(ms / 1000)} seconds`}.`,
      };
    }
    case "fetch_blocked":
      return {
        line: "Private address · Hako won't fetch it",
        explanation: "This address points to a private network, so Hako won't fetch it.",
      };
    case "fetch_too_large":
      return {
        line: "The page is too large",
        explanation: "The page is larger than Hako saves.",
      };
    case "fetch_too_many_redirects":
      return {
        line: "Too many redirects",
        explanation: "The page redirects too many times, so Hako gave up.",
      };
    case "fetch_unsupported_type":
      return {
        line: "Unsupported file type",
        explanation: "Hako can't read this kind of file yet, so it keeps the link only.",
      };
    case "extract_empty":
      return {
        line: "Nothing readable on the page",
        explanation: "The page loaded, but Hako found nothing to read on it.",
      };
    default:
      return fallback;
  }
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
  return type.replaceAll("_", " ");
}
