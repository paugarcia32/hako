import { describe, expect, it } from "vitest";
import { splitSections } from "./split-sections.js";

describe("splitSections", () => {
  it("starts a section at each heading and keeps the markdown", () => {
    const sections = splitSections(
      "# Guide\n\nSee [docs](https://a.example).\n\n## Set *up*\n\nRun it.",
    );

    expect(sections).toEqual([
      { offset: 0, level: 1, title: "Guide", text: "# Guide\n\nSee [docs](https://a.example)." },
      { offset: 41, level: 2, title: "Set *up*", text: "## Set *up*\n\nRun it." },
    ]);
  });

  it("keeps the text before the first heading as an untitled section", () => {
    expect(splitSections("Intro\n\n# One\nText")).toMatchObject([
      { text: "Intro" },
      { title: "One", text: "# One\nText" },
    ]);
    expect(splitSections("Intro\n# One")[0]).not.toHaveProperty("title");
  });

  it("does not take a # inside a code block for a heading", () => {
    const sections = splitSections("# One\n\n```sh\n# comment\n```\n\n~~~\n# other\n~~~\n\n# Two");

    expect(sections.map((s) => s.title)).toEqual(["One", "Two"]);
  });

  it("is one section without headings, and none without text", () => {
    expect(splitSections("Just\r\n\r\ntext")).toEqual([{ offset: 0, text: "Just\n\ntext" }]);
    expect(splitSections(" \n\n")).toEqual([]);
  });
});
