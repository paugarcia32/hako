import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { createApp } from "./app.js";
import { createContainer } from "./container.js";
import { createLogger } from "./logger.js";
import type { Config } from "./models/config.js";
import { signUpOwner, testBaseUrl } from "./testing/index.js";

function bootFrom(dataDir: string) {
  const config: Config = {
    dataDir,
    dbPath: join(dataDir, "hako.db"),
    port: 0,
    logLevel: "silent",
    env: "test",
    baseUrl: testBaseUrl,
  };
  const container = createContainer({ config, log: createLogger(config) });
  return { container, app: createApp(container) };
}

describe("container restart", () => {
  it("keeps the user and the session, using the secret generated in /data", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "hako-restart-"));
    onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));

    const first = bootFrom(dataDir);
    const { cookie } = await signUpOwner(first.app);
    first.container.close();

    const second = bootFrom(dataDir);
    onTestFinished(() => second.container.close());

    const status = await second.app.request("/api/setup/status");
    expect(await status.json()).toEqual({ needsSetup: false });
    const authed = await second.app.request("/api/api-keys", { headers: { Cookie: cookie } });
    expect(authed.status).toBe(200);
  });
});
