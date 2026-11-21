import { describe, expect, it } from "vitest";
import { languageName } from "./language-name.js";

describe("languageName", () => {
  it("names a language code", () => {
    expect(languageName("en", "en")).toBe("English");
  });

  it("names it in English, like the rest of the interface", () => {
    expect(languageName("es")).toBe("Spanish");
  });

  it("returns an unknown code as it is", () => {
    expect(languageName("not a code!", "en")).toBe("not a code!");
  });
});
