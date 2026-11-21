import type { ItemSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { fetchShortReason } from "./fetch-error-message.js";

function failed(extra: Partial<ItemSummary>): ItemSummary {
  return { fetchStatus: "failed", ...extra } as ItemSummary;
}

describe("fetchShortReason", () => {
  it("keeps the part before the explanation of the failure", () => {
    const item = failed({
      fetchFailure: { code: "fetch_http_4xx", details: { httpStatus: 403 } },
    });
    expect(fetchShortReason(item)).toBe("403 Forbidden");
  });

  it("keeps a reason that has no explanation", () => {
    expect(fetchShortReason(failed({ fetchFailure: { code: "fetch_dns" } }))).toBe(
      "DNS lookup failed",
    );
  });

  it("falls back to the fetch error without a failure", () => {
    expect(fetchShortReason(failed({ fetchError: "fetch_timeout" }))).toBe("Timed out");
  });

  it("is empty for a fetched item", () => {
    expect(fetchShortReason({ fetchStatus: "ok" } as ItemSummary)).toBeUndefined();
  });
});
