import { describe, expect, it } from "vitest";
import { sniffFileKind } from "./sniff-file-kind.js";

const bytes = (...values: number[]) => new Uint8Array(values);
const text = (value: string) => new TextEncoder().encode(value);

describe("sniffFileKind", () => {
  it("recognizes the binary formats by their signature", () => {
    expect(sniffFileKind(text("%PDF-1.7\n..."), "report.pdf")).toBe("pdf");
    expect(sniffFileKind(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a), "a.png")).toBe(
      "png",
    );
    expect(sniffFileKind(bytes(0xff, 0xd8, 0xff, 0xe0), "a.jpg")).toBe("jpeg");
    expect(sniffFileKind(text("GIF89a...."), "a.gif")).toBe("gif");
    expect(sniffFileKind(text("RIFF\0\0\0\0WEBPVP8 "), "a.webp")).toBe("webp");
  });

  it("trusts the content over the name: a PNG named .md is a PNG", () => {
    const png = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    expect(sniffFileKind(png, "notes.md")).toBe("png");
  });

  it("tells Markdown from plain text by the extension, both only when the text is valid", () => {
    expect(sniffFileKind(text("# Title\n\nBody"), "notes.md")).toBe("md");
    expect(sniffFileKind(text("# Title"), "notes.markdown")).toBe("md");
    expect(sniffFileKind(text("plain words"), "log.txt")).toBe("txt");
  });

  it("refuses text with NUL bytes, invalid UTF-8 and unknown extensions", () => {
    expect(sniffFileKind(bytes(0x61, 0x00, 0x62), "a.txt")).toBeUndefined();
    expect(sniffFileKind(bytes(0xc3, 0x28), "a.txt")).toBeUndefined();
    expect(sniffFileKind(text("<html></html>"), "page.html")).toBeUndefined();
  });

  it("refuses a .pdf name whose content is not a PDF", () => {
    expect(sniffFileKind(text("<html>fake</html>"), "report.pdf")).toBeUndefined();
  });
});
