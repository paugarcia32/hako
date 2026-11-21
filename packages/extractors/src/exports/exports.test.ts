import { Writable } from "node:stream";
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { parseImportCsv } from "../imports/parse-import-csv.js";
import { parseNetscape } from "../imports/parse-netscape.js";
import type { ExportEntry } from "../models/export-entry.js";
import { buildCsv } from "./build-csv.js";
import { buildNetscape } from "./build-netscape.js";
import { createZipWriter } from "./create-zip-writer.js";

const entries: ExportEntry[] = [
  {
    url: "https://example.com/a?x=1&y=2",
    title: 'Tom & "Jerry" <b>',
    note: "A note\nwith two lines & <tags>",
    tags: ["rust", "web dev"],
    folders: ["Work", "Reading"],
    createdAt: new Date("2026-01-02T03:04:05.000Z"),
    updatedAt: new Date("2026-02-03T04:05:06.000Z"),
    status: "inbox",
  },
  {
    url: "https://example.com/b",
    title: "B",
    tags: [],
    folders: [],
    createdAt: new Date("2026-03-04T05:06:07.000Z"),
    status: "read",
  },
  {
    url: "https://example.com/c",
    title: "C, with comma",
    note: 'He said "hi"',
    tags: ["one"],
    folders: ["Work"],
    createdAt: new Date("2026-04-05T06:07:08.000Z"),
    status: "archived",
  },
];

describe("buildNetscape", () => {
  it("writes the Netscape structure with folders, dates, tags, TOREAD and escaped text", () => {
    const html = buildNetscape(entries);

    expect(html.startsWith("<!DOCTYPE NETSCAPE-Bookmark-file-1>")).toBe(true);
    expect(html).toContain("charset=UTF-8");
    expect(html).toContain("<DT><H3>Work</H3>");
    expect(html).toContain('ADD_DATE="1767323045"');
    expect(html).toContain('LAST_MODIFIED="1770091506"');
    expect(html).toContain('TAGS="rust,web dev"');
    expect(html).toContain('TOREAD="1"');
    expect(html).toContain("Tom &amp; &quot;Jerry&quot; &lt;b&gt;");
    expect(html).toContain("https://example.com/a?x=1&amp;y=2");
  });

  it("round trips through parseNetscape", () => {
    const parsed = parseNetscape(buildNetscape(entries)).sort((a, b) => a.url.localeCompare(b.url));

    expect(
      parsed.map((entry) => ({
        url: entry.url,
        title: entry.title,
        note: entry.note,
        tags: entry.tags,
        folders: entry.folders,
        status: entry.status,
        addedAt: entry.addedAt,
      })),
    ).toEqual([
      {
        url: "https://example.com/a?x=1&y=2",
        title: 'Tom & "Jerry" <b>',
        note: "A note\nwith two lines & <tags>",
        tags: ["rust", "web dev"],
        folders: ["Work", "Reading"],
        status: "inbox",
        addedAt: new Date("2026-01-02T03:04:05.000Z"),
      },
      {
        url: "https://example.com/b",
        title: "B",
        note: undefined,
        tags: [],
        folders: [],
        status: undefined,
        addedAt: new Date("2026-03-04T05:06:07.000Z"),
      },
      {
        url: "https://example.com/c",
        title: "C, with comma",
        note: 'He said "hi"',
        tags: ["one"],
        folders: ["Work"],
        status: undefined,
        addedAt: new Date("2026-04-05T06:07:08.000Z"),
      },
    ]);
  });
});

describe("buildCsv", () => {
  it("writes the header, comma-joined tags, folder path and ISO dates", () => {
    const csv = buildCsv(entries);

    expect(csv.split("\n")[0]).toBe("url,title,note,tags,folder,created,status");
    expect(csv).toContain('"rust, web dev",Work/Reading,2026-01-02T03:04:05.000Z,inbox');
  });

  it("round trips through the generic profile", () => {
    const { profile, entries: parsed } = parseImportCsv(buildCsv(entries));

    expect(profile).toBe("generic");
    expect(parsed).toEqual(
      entries.map((entry) => ({
        url: entry.url,
        title: entry.title,
        ...(entry.note ? { note: entry.note } : {}),
        tags: entry.tags,
        folders: entry.folders,
        addedAt: entry.createdAt,
        status: entry.status,
        dropped: {},
      })),
    );
  });
});

describe("createZipWriter", () => {
  it("writes stored and deflated files that fflate reads back", async () => {
    const chunks: Buffer[] = [];
    const sink = new Writable({
      write(chunk: Buffer, _encoding, done) {
        chunks.push(chunk);
        done();
      },
    });
    const original = new Uint8Array([1, 2, 3, 4, 5, 0, 255]);
    const json = JSON.stringify({ items: Array.from({ length: 200 }, (_, i) => `item ${i}`) });

    const zip = createZipWriter(sink);
    await zip.addFile("hako-export.json", new TextEncoder().encode(json), { compress: true });
    await zip.addFile("files/abc/doc.pdf", original, { compress: false });
    await zip.finish();

    const files = unzipSync(new Uint8Array(Buffer.concat(chunks)));
    expect(Object.keys(files).sort()).toEqual(["files/abc/doc.pdf", "hako-export.json"]);
    expect(strFromU8(files["hako-export.json"] ?? new Uint8Array())).toBe(json);
    expect(files["files/abc/doc.pdf"]).toEqual(original);
    expect(sink.writableEnded).toBe(true);
  });

  it("writes a file piece by piece", async () => {
    const chunks: Buffer[] = [];
    const sink = new Writable({
      write(chunk: Buffer, _encoding, done) {
        chunks.push(chunk);
        done();
      },
    });
    const lines = Array.from(
      { length: 300 },
      (_, i) => `{"n":${i}}
`,
    );

    const zip = createZipWriter(sink);
    const entry = zip.openFile("items.jsonl", { compress: true });
    for (const line of lines) await entry.write(new TextEncoder().encode(line));
    await entry.close();
    await zip.addFile("hako-export.json", new TextEncoder().encode("{}"), { compress: true });
    await zip.finish();

    const files = unzipSync(new Uint8Array(Buffer.concat(chunks)));
    expect(strFromU8(files["items.jsonl"] ?? new Uint8Array())).toBe(lines.join(""));
    expect(strFromU8(files["hako-export.json"] ?? new Uint8Array())).toBe("{}");
  });
});
