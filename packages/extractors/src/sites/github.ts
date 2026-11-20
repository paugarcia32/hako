import { z } from "zod";
import type { SiteAdapter } from "../models/site-adapter.js";
import { toResult } from "./to-result.js";

const Repo = z.object({ full_name: z.string(), description: z.string().nullish() });
const Readme = z.object({ content: z.string(), encoding: z.literal("base64") });
const Issue = z.object({
  title: z.string(),
  body: z.string().nullish(),
  user: z.object({ login: z.string() }).nullish(),
  pull_request: z.object({}).passthrough().nullish(),
});

// Paths that look like a repo but are GitHub's own pages.
const githubIcon = "https://github.com/favicon.ico";

const reserved = new Set([
  "orgs",
  "settings",
  "features",
  "topics",
  "collections",
  "marketplace",
  "sponsors",
]);

function parsePath(url: URL) {
  const [owner, repo, kind, number] = url.pathname.split("/").filter(Boolean);
  if (!owner || !repo || reserved.has(owner)) return undefined;
  if ((kind === "issues" || kind === "pull") && number && /^\d+$/.test(number)) {
    return { owner, repo, number };
  }
  return kind === undefined ? { owner, repo } : undefined;
}

export const githubAdapter: SiteAdapter = {
  name: "github",
  matches: (url) => url.hostname === "github.com" && parsePath(url) !== undefined,
  async run(url, fetchJson) {
    const path = parsePath(url);
    if (!path) return undefined;
    const api = `https://api.github.com/repos/${path.owner}/${path.repo}`;
    if ("number" in path) {
      const issue = Issue.parse(await fetchJson(`${api}/issues/${path.number}`));
      const kind = issue.pull_request ? "Pull request" : "Issue";
      return toResult("github", {
        title: issue.title,
        siteName: `${path.owner}/${path.repo}`,
        faviconUrl: githubIcon,
        description: issue.user ? `${kind} #${path.number} by ${issue.user.login}` : undefined,
        contentMd: issue.body ?? undefined,
      });
    }
    const repo = Repo.parse(await fetchJson(api));
    // Many repos have no README (404); the repo itself is still a good result.
    const readme = Readme.safeParse(await fetchJson(`${api}/readme`).catch(() => undefined));
    return toResult("github", {
      title: repo.full_name,
      siteName: "GitHub",
      faviconUrl: githubIcon,
      description: repo.description ?? undefined,
      contentMd: readme.success
        ? Buffer.from(readme.data.content, "base64").toString("utf8")
        : undefined,
    });
  },
};
