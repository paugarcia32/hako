import { operationKinds } from "@hako/schemas";
import { iconGlyphs } from "@hako/ui";
import { describe, expect, it } from "vitest";
import { operationKindIcons } from "./operation-kind-icons.js";

describe("operationKindIcons", () => {
  it("has a real icon for every kind", () => {
    for (const kind of operationKinds) expect(iconGlyphs[operationKindIcons[kind]]).toBeDefined();
  });

  it("uses the design's icons", () => {
    expect(operationKindIcons).toMatchObject({
      save: "inbox",
      note: "note",
      tag: "tag",
      move: "move",
      merge: "merge",
      archive: "archive",
      other: "activity",
    });
  });
});
