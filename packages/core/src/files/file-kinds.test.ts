import { fileKinds as columnKinds } from "@hako/db";
import { fileKinds } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { downloadName, titleFromFileName } from "./file-kinds.js";

describe("file kinds", () => {
  it("are the same list in the API contract and in the database column", () => {
    expect([...columnKinds]).toEqual([...fileKinds]);
  });
});

describe("titleFromFileName", () => {
  it("drops the folder and the extension", () => {
    expect(titleFromFileName("C:\\docs\\Annual report.pdf")).toBe("Annual report");
    expect(titleFromFileName(".pdf")).toBe("Untitled file");
  });
});

describe("downloadName", () => {
  it("adds the kind's extension unless the title already has one of its names", () => {
    expect(downloadName("Report v1.2", "pdf")).toBe("Report v1.2.pdf");
    expect(downloadName("scan.PDF", "pdf")).toBe("scan.PDF");
    expect(downloadName("photo.jpeg", "jpeg")).toBe("photo.jpeg");
    expect(downloadName("notes", "md")).toBe("notes.md");
    expect(downloadName("a/b", "txt")).toBe("a-b.txt");
  });
});
