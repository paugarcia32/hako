import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { createTestContainer } from "./testing/index.js";

describe("web app", () => {
  let webDir: string;

  beforeEach(() => {
    webDir = mkdtempSync(join(tmpdir(), "hako-web-"));
    writeFileSync(join(webDir, "index.html"), "<!doctype html><title>Hako</title>");
    writeFileSync(join(webDir, "manifest.webmanifest"), '{"name":"Hako"}');
  });

  afterEach(() => rmSync(webDir, { recursive: true, force: true }));

  function webApp() {
    const { container } = createTestContainer();
    return createApp(container, { webDir });
  }

  it("serves the manifest as a web app manifest", async () => {
    const res = await webApp().request("/manifest.webmanifest");

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/manifest+json");
    expect(await res.json()).toEqual({ name: "Hako" });
  });

  it("answers the share target with the web app", async () => {
    const res = await webApp().request(
      "/share?title=Post&text=Look%20https%3A%2F%2Fexample.com&url=",
    );

    expect(res.status).toBe(200);
    expect(await res.text()).toContain("<title>Hako</title>");
  });
});
