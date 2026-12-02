import { describe, expect, it } from "vitest";
import { HealthResponse } from "./health-response.js";

describe("HealthResponse", () => {
  it("accepts an ok status with a version and the file size limit", () => {
    expect(HealthResponse.parse({ status: "ok", version: "0.1.0", maxFileMb: 50 })).toEqual({
      status: "ok",
      version: "0.1.0",
      maxFileMb: 50,
    });
  });

  it.each([
    [{ status: "down", version: "0.1.0", maxFileMb: 50 }],
    [{ status: "ok", maxFileMb: 50 }],
    [{ status: "ok", version: "", maxFileMb: 50 }],
    [{ status: "ok", version: "0.1.0" }],
    [{ status: "ok", version: "0.1.0", maxFileMb: 0 }],
  ])("rejects %o", (input) => {
    expect(HealthResponse.safeParse(input).success).toBe(false);
  });
});
