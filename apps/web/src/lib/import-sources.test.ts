import { importFormats } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  defaultImportSourceId,
  importSourceFor,
  importSourceOf,
  importSources,
} from "./import-sources.js";

describe("importSources", () => {
  it("has one entry per id, each with a label, a hint and dotted extensions", () => {
    const ids = importSources.map((source) => source.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const source of importSources) {
      expect(source.label).not.toBe("");
      expect(source.hint).not.toBe("");
      for (const extension of source.accept.split(",")) expect(extension).toMatch(/^\.[a-z]+$/);
    }
  });

  it("accepts the file types of every format the server reads", () => {
    const accepted = new Set(importSources.flatMap((source) => source.accept.split(",")));
    const extensionOfFormat = { netscape: ".html", csv: ".csv", pinboard: ".json", urls: ".txt" };
    for (const format of importFormats) expect(accepted).toContain(extensionOfFormat[format]);
  });

  it("starts on the browser bookmarks and looks sources up by id", () => {
    expect(importSourceOf(defaultImportSourceId).accept).toBe(".html,.htm");
    expect(importSourceOf("pinboard").accept).toBe(".json");
  });
});

describe("importSourceFor", () => {
  it.each([
    [{ format: "urls" }, "browser", "urls"],
    [{ format: "pinboard" }, "browser", "pinboard"],
    [{ format: "csv", csvProfile: "pocket" }, "browser", "pocket"],
    [{ format: "csv", csvProfile: "readwise" }, "browser", "readwise"],
    [{ format: "netscape" }, "raindrop", "raindrop"],
    [{ format: "netscape" }, "pocket", "browser"],
    [{ format: "csv", csvProfile: "generic" }, "urls", "urls"],
  ] as const)("%o picked with %s selects %s", (detected, current, expected) => {
    expect(importSourceFor(detected, current)).toBe(expected);
  });
});
