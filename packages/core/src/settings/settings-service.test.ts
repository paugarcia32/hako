import { describe, expect, it } from "vitest";
import { ForbiddenError } from "../errors.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createSettingsService } from "./settings-service.js";

describe("settingsService", () => {
  it("defaults the trash retention to 30 days and changes it", () => {
    const runtime = createTestRuntime();
    const settings = createSettingsService(runtime);

    expect(settings.get()).toEqual({
      trashRetention: 30,
      feedRefreshMinutes: 60,
      archiveFallback: false,
      agentSessionGapMinutes: 30,
      defaultLayout: "list",
    });
    expect(settings.update(user, { trashRetention: "never" })).toEqual({
      trashRetention: "never",
      feedRefreshMinutes: 60,
      archiveFallback: false,
      agentSessionGapMinutes: 30,
      defaultLayout: "list",
    });
    expect(settings.get()).toMatchObject({ trashRetention: "never" });
    expect(runtime.store.activity.list().at(-1)).toMatchObject({
      action: "settings.updated",
      data: { "trash.retentionDays": { from: 30, to: "never" } },
    });
  });

  it("groups agent actions 30 minutes apart by default and changes the gap", () => {
    const runtime = createTestRuntime();
    const settings = createSettingsService(runtime);

    expect(settings.get().agentSessionGapMinutes).toBe(30);
    expect(settings.update(user, { agentSessionGapMinutes: 90 }).agentSessionGapMinutes).toBe(90);
    expect(
      runtime.store.operations.findById(runtime.store.activity.list().at(-1)?.operationId ?? ""),
    ).toMatchObject({ label: "Changed agent session gap" });
  });

  it("keeps the archive fallback off until the user turns it on", () => {
    const runtime = createTestRuntime();
    const settings = createSettingsService(runtime);

    expect(settings.update(user, { archiveFallback: true }).archiveFallback).toBe(true);
    expect(settings.get().archiveFallback).toBe(true);
    expect(runtime.store.activity.list().at(-1)).toMatchObject({
      action: "settings.updated",
      data: { "fetch.archiveFallback": { from: false, to: true } },
    });
  });

  it("shows items as a list until the user prefers the board", () => {
    const runtime = createTestRuntime();
    const settings = createSettingsService(runtime);

    expect(settings.update(user, { defaultLayout: "board" }).defaultLayout).toBe("board");
    expect(settings.get().defaultLayout).toBe("board");
    expect(runtime.store.activity.list().at(-1)).toMatchObject({
      action: "settings.updated",
      data: { "items.defaultLayout": { from: "list", to: "board" } },
    });
  });

  it("changes the feed refresh interval and reschedules healthy feeds only", () => {
    const runtime = createTestRuntime();
    const settings = createSettingsService(runtime);
    const base = {
      kind: "rss" as const,
      title: "Feed",
      destination: "feeds" as const,
      createdBy: "user",
      createdAt: runtime.now(),
      updatedAt: runtime.now(),
      lastFetchedAt: runtime.now(),
    };
    const backoff = new Date(runtime.now().getTime() + 8 * 60 * 60 * 1000);
    runtime.store.feeds.insert({
      ...base,
      id: "ok",
      url: "https://a.example/feed",
      nextFetchAt: runtime.now(),
      consecutiveFailures: 0,
    });
    runtime.store.feeds.insert({
      ...base,
      id: "bad",
      url: "https://b.example/feed",
      nextFetchAt: backoff,
      consecutiveFailures: 3,
    });

    expect(settings.update(user, { feedRefreshMinutes: 15 }).feedRefreshMinutes).toBe(15);

    expect(runtime.store.feeds.findById("ok")?.nextFetchAt).toEqual(
      new Date(runtime.now().getTime() + 15 * 60 * 1000),
    );
    expect(runtime.store.feeds.findById("bad")?.nextFetchAt).toEqual(backoff);
    expect(runtime.store.activity.list().at(-1)).toMatchObject({
      data: { "feeds.refreshMinutes": { from: 60, to: 15 } },
    });
  });

  it("is changed by the web session only", () => {
    const settings = createSettingsService(createTestRuntime());

    expect(() => settings.update(keyActor("reorganize", true), { trashRetention: 7 })).toThrow(
      ForbiddenError,
    );
  });
});
