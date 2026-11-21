import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sniffImportFormat } from "./sniff-import-format.js";

const bytes = (name: string) =>
  new Uint8Array(readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url)));
const encode = (text: string) => new TextEncoder().encode(text);

describe("sniffImportFormat", () => {
  it.each(["chrome.html", "firefox.html", "raindrop.html", "linkding.html"])(
    "recognizes %s as Netscape",
    (name) => {
      expect(sniffImportFormat(bytes(name), name)).toEqual({ format: "netscape" });
    },
  );

  it.each([
    ["raindrop.csv", "raindrop"],
    ["pocket-handwritten.csv", "pocket"],
    ["instapaper-handwritten.csv", "instapaper"],
    ["readwise-handwritten.csv", "readwise"],
    ["generic.csv", "generic"],
    ["custom-columns.csv", "generic"],
  ])("recognizes %s as the %s CSV profile", (name, profile) => {
    expect(sniffImportFormat(bytes(name), name)).toEqual({ format: "csv", profile });
  });

  it("recognizes a Netscape file without the DOCTYPE by its links", () => {
    const html = encode('<DL><p><DT><A HREF="https://example.com">x</A></DL>');
    expect(sniffImportFormat(html, "export.htm")).toEqual({ format: "netscape" });
  });

  it("refuses a PDF renamed to .html", () => {
    expect(() =>
      sniffImportFormat(bytes("not-bookmarks.pdf-named-as.html"), "bookmarks.html"),
    ).toThrow(expect.objectContaining({ code: "import_unrecognized" }));
  });

  it("refuses binary data, invalid UTF-8 and unrelated text", () => {
    for (const data of [
      new Uint8Array([0x00, 0x01, 0x02]),
      new Uint8Array([0xff, 0xfe, 0xfd, 0x3c]),
      encode("just some words"),
      bytes("unknown-header.csv"),
    ]) {
      expect(() => sniffImportFormat(data, "x.csv")).toThrow(
        expect.objectContaining({ code: "import_unrecognized" }),
      );
    }
  });
});
