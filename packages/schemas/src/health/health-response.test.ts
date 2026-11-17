import { describe, expect, it } from "vitest";
import { HealthResponse } from "./health-response.js";

describe("HealthResponse", () => {
  it("accepts an ok status with a version", () => {
    expect(HealthResponse.parse({ status: "ok", version: "0.1.0" })).toEqual({
      status: "ok",
      version: "0.1.0",
    });
  });

  it.each([
    [{ status: "down", version: "0.1.0" }],
    [{ status: "ok" }],
    [{ status: "ok", version: "" }],
  ])("rejects %o", (input) => {
    expect(HealthResponse.safeParse(input).success).toBe(false);
  });
});
