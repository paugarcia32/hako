import type { ItemSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { fetchIndicatorState, fetchProgressText } from "./fetch-progress-text.js";

describe("fetchProgressText", () => {
  it("says queued while the job waits", () => {
    expect(fetchProgressText({ state: "queued", attempt: 0, maxAttempts: 3 })).toBe("Queued");
  });

  it("says fetching while the job runs", () => {
    expect(fetchProgressText({ state: "running", attempt: 1, maxAttempts: 3 })).toBe("Fetching…");
  });

  it("counts the attempts when retrying", () => {
    expect(fetchProgressText({ state: "retrying", attempt: 2, maxAttempts: 3 })).toBe(
      "Retrying (2 of 3)",
    );
  });

  it("falls back to fetching without progress", () => {
    expect(fetchProgressText(undefined)).toBe("Fetching…");
  });
});

describe("fetchIndicatorState", () => {
  it("follows the job while the item is pending", () => {
    const item = { fetchStatus: "pending" } as ItemSummary;
    expect(fetchIndicatorState(item)).toBe("pending");
    expect(
      fetchIndicatorState({
        ...item,
        fetchProgress: { state: "queued", attempt: 0, maxAttempts: 3 },
      }),
    ).toBe("queued");
    expect(
      fetchIndicatorState({
        ...item,
        fetchProgress: { state: "retrying", attempt: 2, maxAttempts: 3 },
      }),
    ).toBe("retrying");
  });

  it("keeps the status of an item that is not pending", () => {
    expect(fetchIndicatorState({ fetchStatus: "failed" } as ItemSummary)).toBe("failed");
  });
});
