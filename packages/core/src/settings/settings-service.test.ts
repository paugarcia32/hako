import { describe, expect, it } from "vitest";
import { ForbiddenError } from "../errors.js";
import { createTestRuntime, keyActor, user } from "../testing/index.js";
import { createSettingsService } from "./settings-service.js";

describe("settingsService", () => {
  it("defaults the trash retention to 30 days and changes it", () => {
    const runtime = createTestRuntime();
    const settings = createSettingsService(runtime);

    expect(settings.get()).toEqual({ trashRetention: 30 });
    expect(settings.update(user, { trashRetention: "never" })).toEqual({ trashRetention: "never" });
    expect(settings.get()).toEqual({ trashRetention: "never" });
    expect(runtime.store.activity.list().at(-1)).toMatchObject({
      action: "settings.updated",
      data: { "trash.retentionDays": { from: 30, to: "never" } },
    });
  });

  it("is changed by the web session only", () => {
    const settings = createSettingsService(createTestRuntime());

    expect(() => settings.update(keyActor("reorganize", true), { trashRetention: 7 })).toThrow(
      ForbiddenError,
    );
  });
});
