import { describe, expect, it } from "vitest";
import { buildPdf } from "../testing/build-pdf.js";
import { extractPdf } from "./extract-pdf.js";
import { openPdf } from "./open-pdf.js";

const options = { dpi: 72, timeoutMs: 30_000 };

describe("openPdf", () => {
  it("reads pages and renders PNGs from one document", async () => {
    const pdf = await openPdf(buildPdf([{ text: "First" }, { text: "Second" }], "Title"));
    try {
      expect(pdf.pages).toBe(2);
      expect(await pdf.title()).toBe("Title");
      expect(await pdf.pageText(2)).toContain("Second");
      const png = await pdf.renderPage(1, options);
      expect(Array.from(png.slice(1, 4))).toEqual([0x50, 0x4e, 0x47]);
    } finally {
      await pdf.destroy();
    }
  });

  it("cuts a page short at its time limit and keeps working on the next call", async () => {
    const rgb = new Uint8Array(1500 * 1500 * 3).fill(200);
    const pdf = await openPdf(
      buildPdf([{ image: { width: 1500, height: 1500, rgb } }, { text: "Second" }]),
    );
    try {
      await expect(pdf.renderPage(1, { dpi: 300, timeoutMs: 1 })).rejects.toMatchObject({
        code: "pdf_page_timeout",
        details: { page: 1 },
      });
      expect(await pdf.pageText(2)).toContain("Second");
      expect((await pdf.renderPage(2, options)).length).toBeGreaterThan(0);
    } finally {
      await pdf.destroy();
    }
  });

  it("rejects calls on a destroyed document", async () => {
    const pdf = await openPdf(buildPdf([{ text: "First" }]));
    await pdf.destroy();
    await expect(pdf.pageText(1)).rejects.toMatchObject({ code: "file_unreadable" });
  });

  it("reports bytes that are not a PDF as unreadable", async () => {
    await expect(openPdf(new TextEncoder().encode("nope"))).rejects.toMatchObject({
      code: "file_unreadable",
    });
  });
});

describe("pdf work off the main thread", () => {
  it("keeps the event loop ticking while a large PDF is read", async () => {
    const bytes = buildPdf(Array.from({ length: 300 }, (_, i) => ({ text: `page ${i}` })));
    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
    }, 1);
    try {
      const result = await extractPdf(bytes, { maxPages: 500 });
      expect(result.pages).toHaveLength(300);
    } finally {
      clearInterval(timer);
    }
    expect(ticks).toBeGreaterThan(5);
  });
});
