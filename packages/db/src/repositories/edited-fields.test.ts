import { describe, expect, it } from "vitest";
import { editedFieldsOf, storedEditedFields } from "./edited-fields.js";

describe("storedEditedFields", () => {
  it("leaves the title out, since title_source records it", () => {
    expect(storedEditedFields(["title", "description", "image"])).toEqual(["description", "image"]);
  });
});

describe("editedFieldsOf", () => {
  it("adds the title when title_source is user, in the canonical order", () => {
    expect(editedFieldsOf(["image", "description"], "user")).toEqual([
      "title",
      "description",
      "image",
    ]);
  });

  it("never lists the title when title_source is not user", () => {
    expect(editedFieldsOf(["title", "content"], "extracted")).toEqual(["content"]);
  });
});
