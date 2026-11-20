import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractArticle } from "../extract/extract-article.js";
import { assessPage, isGenericTitle } from "./assess-page.js";

const fixture = (dir: string, name: string) =>
  readFileSync(new URL(`${dir}/${name}`, import.meta.url), "utf8");

async function assess(html: string, url: string) {
  return assessPage(html, url, await extractArticle(html, url));
}

describe("assessPage", () => {
  it.each([
    [
      "Reddit's challenge page",
      "reddit-challenge.html",
      "https://www.reddit.com/r/ErgoMechKeyboards/comments/1y12qwm/transparent_corne/",
      "challenge_page",
    ],
    [
      "a Cloudflare challenge",
      "cloudflare-challenge.html",
      "https://medium.example/post",
      "challenge_page",
    ],
    ["a login wall", "login-wall.html", "https://www.instagram.com/p/abc/", "login_wall"],
  ])("marks %s as limited", async (_name, file, url, reason) => {
    expect(await assess(fixture("./__fixtures__", file), url)).toEqual({ ok: false, reason });
  });

  it("marks a page titled only with the site name as generic", () => {
    const article = { title: "Reddit", contentMd: "", wordCount: 0, siteName: "reddit.com" };

    expect(
      assessPage("<html></html>", "https://www.reddit.com/r/x/comments/1/y/", article),
    ).toEqual({
      ok: false,
      reason: "generic_page",
    });
  });

  it.each([
    [
      "an honest landing page",
      "./__fixtures__",
      "honest-landing.html",
      "https://plotline.example/",
    ],
    ["an article", "../extract/__fixtures__", "blog-post.html", "https://notes.example/wal"],
  ])("keeps %s as ok", async (_name, dir, file, url) => {
    expect(await assess(fixture(dir, file), url)).toEqual({ ok: true });
  });
});

describe("isGenericTitle", () => {
  it.each([
    ["Reddit", "https://www.reddit.com/r/a", undefined, true],
    ["reddit.com", "https://www.reddit.com/r/a", undefined, true],
    ["Medium", "https://blog.example.com/a", "Medium", true],
    ["Transparent corne", "https://www.reddit.com/r/a", undefined, false],
    [undefined, "https://www.reddit.com/r/a", undefined, true],
    ["Plotline", "https://plotline.example/", undefined, false],
    ["Plotline", "https://plotline.example", undefined, false],
  ])("%s on %s is generic: %s", (title, url, siteName, generic) => {
    expect(isGenericTitle(title, url, siteName)).toBe(generic);
  });
});
