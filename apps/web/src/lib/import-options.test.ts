import { describe, expect, it } from "vitest";
import { defaultImportForm, effectiveFolders, toImportOptions } from "./import-options.js";

describe("toImportOptions", () => {
  it("starts with skip, folders as projects, Inbox and fetching on", () => {
    expect(toImportOptions(defaultImportForm)).toEqual({
      duplicates: "skip",
      folders: "projects",
      defaultStatus: "inbox",
      fetch: true,
    });
  });

  it("sends the target project and the trimmed extra tag when set", () => {
    const options = toImportOptions({
      ...defaultImportForm,
      projectId: "p1",
      extraTag: " from-raindrop ",
      duplicates: "merge",
      fetch: false,
    });
    expect(options).toMatchObject({
      projectId: "p1",
      extraTag: "from-raindrop",
      duplicates: "merge",
      fetch: false,
    });
  });

  it("turns folders into tags when everything goes to one project", () => {
    const values = { ...defaultImportForm, projectId: "p1" };
    expect(effectiveFolders(values)).toBe("tags");
    expect(effectiveFolders({ ...values, folders: "ignore" })).toBe("ignore");
    expect(toImportOptions(values).folders).toBe("tags");
  });
});
