import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { supportedFilesAccept } from "./lib/supported-files.js";
import { WebAppManifest } from "./models/web-app-manifest.js";

const publicDir = new URL("../public/", import.meta.url);
const manifest = WebAppManifest.parse(
  JSON.parse(readFileSync(new URL("manifest.webmanifest", publicDir), "utf8")),
);

describe("web app manifest", () => {
  it("posts shares to /share as a form the service worker reads", () => {
    const { action, method, enctype, params } = manifest.share_target;
    expect({ action, method, enctype }).toEqual({
      action: "/share",
      method: "POST",
      enctype: "multipart/form-data",
    });
    expect([params.title, params.text, params.url]).toEqual(["title", "text", "url"]);
    expect(params.files.map((files) => files.name)).toEqual(["files"]);
  });

  it("accepts the files Hako can read", () => {
    const [files] = manifest.share_target.params.files;
    expect(files?.accept).toEqual(supportedFilesAccept.split(","));
  });

  it("offers Add item and Search as app shortcuts, on routes that exist", () => {
    expect(manifest.shortcuts).toEqual([
      expect.objectContaining({ name: "Add item", url: "/add" }),
      expect.objectContaining({ name: "Search", url: "/search" }),
    ]);
    const routes = readFileSync(new URL("./router.tsx", import.meta.url), "utf8");
    for (const { url } of manifest.shortcuts) expect(routes).toContain(`path: "${url}"`);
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
