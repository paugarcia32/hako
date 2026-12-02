import { describe, expect, it } from "vitest";
import { planDrop, skippedMessage } from "./drop-plan.js";

const file = (name: string, type = "", bytes = 10) =>
  new File([new Uint8Array(bytes)], name, { type });

describe("planDrop", () => {
  it("uploads supported files and skips the rest with a reason", () => {
    const pdf = file("paper.pdf", "application/pdf");
    const notes = file("notes.md");
    const zip = file("report.zip", "application/zip");
    const big = file("scan.pdf", "application/pdf", 2 * 1024 * 1024);

    const plan = planDrop([pdf, zip, notes, big], 1);

    expect(plan.uploads).toEqual([pdf, notes]);
    expect(plan.skipped).toEqual([
      { file: zip, reason: "unsupported" },
      { file: big, reason: "too-large" },
    ]);
  });

  it("sends a bookmarks export to Import and saves nothing else", () => {
    const bookmarks = file("bookmarks.html", "text/html");

    expect(planDrop([file("a.pdf", "application/pdf"), bookmarks], 50)).toEqual({
      importFile: bookmarks,
      uploads: [],
      skipped: [],
    });
  });
});

describe("skippedMessage", () => {
  it("names one skipped file and why", () => {
    expect(skippedMessage([{ file: file("report.zip"), reason: "unsupported" }], 50)).toBe(
      "Skipped report.zip · only PDF, images, Markdown or text",
    );
    expect(skippedMessage([{ file: file("scan.pdf"), reason: "too-large" }], 50)).toBe(
      "Skipped scan.pdf · over 50 MB",
    );
  });

  it("counts several", () => {
    const skipped = [
      { file: file("a.zip"), reason: "unsupported" as const },
      { file: file("b.pdf"), reason: "too-large" as const },
    ];
    expect(skippedMessage(skipped, 50)).toBe(
      "Skipped 2 files · only PDF, images, Markdown or text, up to 50 MB each",
    );
  });
});
