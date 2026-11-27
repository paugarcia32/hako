import { describe, expect, it } from "vitest";
import { fileDetails } from "./file-details.js";
import { isSupportedFile } from "./supported-files.js";

const file = (name: string, type = "") => new File(["x"], name, { type });

describe("isSupportedFile", () => {
  it("takes the kinds Hako reads, by name or MIME type", () => {
    expect(isSupportedFile(file("report.pdf", "application/pdf"))).toBe(true);
    expect(isSupportedFile(file("scan.PNG", "image/png"))).toBe(true);
    expect(isSupportedFile(file("notes.md"))).toBe(true);
    expect(isSupportedFile(file("log.txt", "text/plain"))).toBe(true);
  });

  it("refuses what the server would refuse", () => {
    expect(isSupportedFile(file("page.html", "text/html"))).toBe(false);
    expect(isSupportedFile(file("drawing.svg", "image/svg+xml"))).toBe(false);
    expect(isSupportedFile(file("archive.zip", "application/zip"))).toBe(false);
  });
});

describe("fileDetails", () => {
  const base = {
    id: "1",
    title: "t",
    untitled: false,
    type: "file" as const,
    status: "inbox" as const,
    tags: [],
    suggestedTags: [],
    createdBy: "user",
    fetchStatus: "ok" as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it("names the kind, and the pages of a PDF", () => {
    expect(
      fileDetails({
        ...base,
        file: { kind: "pdf", mimeType: "application/pdf", bytes: 1, pageCount: 12 },
      }),
    ).toBe("PDF · 12 pages");
    expect(
      fileDetails({ ...base, file: { kind: "md", mimeType: "text/markdown", bytes: 1 } }),
    ).toBe("Markdown");
  });

  it("is nothing for a link", () => {
    expect(fileDetails({ ...base, type: "link", url: "https://a.example" })).toBeUndefined();
  });
});
