import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SharePageSearch } from "./models/share-page-search.js";
import { WebAppManifest } from "./models/web-app-manifest.js";

const publicDir = new URL("../public/", import.meta.url);
const manifest = WebAppManifest.parse(
  JSON.parse(readFileSync(new URL("manifest.webmanifest", publicDir), "utf8")),
);

describe("web app manifest", () => {
  it("shares to the /share route with the params it reads", () => {
    expect(manifest.share_target).toEqual({
      action: "/share",
      method: "GET",
      params: { title: "title", text: "text", url: "url" },
    });
    expect(Object.keys(SharePageSearch.shape).sort()).toEqual(
      Object.values(manifest.share_target.params).sort(),
    );
  });

  it("lists installable icons that exist", () => {
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
    for (const icon of manifest.icons) {
      expect(existsSync(new URL(`.${icon.src}`, publicDir))).toBe(true);
    }
  });
});
