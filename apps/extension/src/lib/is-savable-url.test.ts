import { describe, expect, it } from "vitest";
import { isSavableUrl } from "./is-savable-url.js";

describe("isSavableUrl", () => {
  it.each([
    "https://example.com/article",
    "http://localhost:8080/page",
    "https://chrome.google.com/search",
    "https://addons.mozilla.org.evil.example/",
  ])("accepts %s", (url) => {
    expect(isSavableUrl(url)).toBe(true);
  });

  it.each([
    undefined,
    "",
    "not a url",
    "chrome://extensions",
    "about:blank",
    "about:addons",
    "file:///C:/notes.txt",
    "moz-extension://abc/options.html",
    "chrome-extension://abc/popup.html",
    "view-source:https://example.com",
    "https://chromewebstore.google.com/detail/abc",
    "https://chrome.google.com/webstore/detail/abc",
    "https://addons.mozilla.org/en-US/firefox/addon/abc/",
    "https://microsoftedge.microsoft.com/addons/detail/abc",
  ])("rejects %s", (url) => {
    expect(isSavableUrl(url)).toBe(false);
  });
});
