import { describe, expect, it } from "vitest";
import { buildExportScope } from "./export-request.js";

describe("buildExportScope", () => {
  it("builds each scope", () => {
    expect(buildExportScope("library", undefined, undefined)).toEqual({ kind: "library" });
    expect(buildExportScope("project", "p1", "q")).toEqual({ kind: "project", projectId: "p1" });
    expect(buildExportScope("view", "p1", "tag:ai")).toEqual({ kind: "query", query: "tag:ai" });
  });

  it("is incomplete without a project or a query", () => {
    expect(buildExportScope("project", undefined, "q")).toBeUndefined();
    expect(buildExportScope("view", "p1", undefined)).toBeUndefined();
  });
});
