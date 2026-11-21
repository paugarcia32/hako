import { describe, expect, it } from "vitest";
import { buildPdf } from "../testing/build-pdf.js";
import { extractPdf } from "./extract-pdf.js";

describe("extractPdf", () => {
  it("returns the text layer of each page, in order", async () => {
    const bytes = buildPdf([{ text: "Quarterly revenue grew" }, { text: "Hiring plan" }]);
    const result = await extractPdf(bytes, { maxPages: 500 });
    expect(result.pages).toHaveLength(2);
    expect(result.pages[0]).toContain("Quarterly revenue grew");
    expect(result.pages[1]).toContain("Hiring plan");
    expect(result.title).toBeUndefined();
  });

  it("reads the title from the document metadata", async () => {
    const bytes = buildPdf([{ text: "Body" }], "Annual report");
    expect((await extractPdf(bytes, { maxPages: 500 })).title).toBe("Annual report");
  });

  it("returns an empty text for a page with no text layer", async () => {
    const rgb = new Uint8Array(4 * 4 * 3).fill(255);
    const result = await extractPdf(buildPdf([{ image: { width: 4, height: 4, rgb } }]), {
      maxPages: 500,
    });
    expect(result.pages).toEqual([""]);
  });

  it("refuses a PDF over the page limit", async () => {
    const bytes = buildPdf([{ text: "a" }, { text: "b" }, { text: "c" }]);
    await expect(extractPdf(bytes, { maxPages: 2 })).rejects.toMatchObject({
      code: "pdf_too_many_pages",
      details: { pages: 3, maxPages: 2 },
    });
  });

  it("stops reading a PDF that takes over its time budget", async () => {
    const bytes = buildPdf(Array.from({ length: 200 }, (_, i) => ({ text: `page ${i}` })));
    await expect(extractPdf(bytes, { maxPages: 500, timeoutMs: 1 })).rejects.toMatchObject({
      code: "pdf_timeout",
    });
  });

  it("reports a file that is not a PDF as unreadable", async () => {
    await expect(
      extractPdf(new TextEncoder().encode("<html>not a pdf</html>"), { maxPages: 500 }),
    ).rejects.toMatchObject({ code: "file_unreadable" });
  });
});
