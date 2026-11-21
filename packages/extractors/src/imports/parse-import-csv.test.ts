import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseImportCsv } from "./parse-import-csv.js";
import { parseNetscape } from "./parse-netscape.js";

const fixture = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

const at = (seconds: number) => new Date(seconds * 1000);

describe("parseImportCsv", () => {
  it("reads the Raindrop export with multi-line fields and whole folder names", () => {
    const { profile, entries } = parseImportCsv(fixture("raindrop.csv"));

    expect(profile).toBe("raindrop");
    expect(entries).toEqual([
      {
        url: "https://example.com/a",
        title: "Ben Davis - dev & youtuber",
        note: "First note",
        description: "A line\nand a second line, with a comma",
        imageUrl: "https://example.com/a.png",
        tags: ["SWE"],
        folders: [],
        addedAt: new Date("2026-10-26T12:16:08.945Z"),
        dropped: {},
      },
      {
        url: "https://example.com/b",
        title: "Second link",
        tags: [],
        folders: [],
        addedAt: new Date("2026-10-26T12:16:40.000Z"),
        dropped: { favorite: true },
      },
      {
        url: "https://example.com/c",
        title: "Docs home",
        note: "Highlighted page",
        description: "Documentation overview",
        imageUrl: "https://example.com/c.png",
        tags: ["docs", "SWE"],
        folders: ["Documentation"],
        addedAt: new Date("2026-10-26T12:20:00.000Z"),
        dropped: { highlights: 2 },
      },
      {
        url: "https://example.com/d",
        title: 'Design "systems"',
        tags: ["design"],
        folders: ["UI/UX"],
        addedAt: new Date("2026-10-26T12:23:20.000Z"),
        dropped: {},
      },
    ]);
  });

  it("gives the same urls, folders, tags and dates for Raindrop HTML and CSV", () => {
    const summary = (entries: ReturnType<typeof parseNetscape>) =>
      entries.map((entry) => ({
        url: entry.url,
        title: entry.title,
        folders: entry.folders,
        tags: entry.tags,
        added: Math.floor((entry.addedAt?.getTime() ?? 0) / 1000),
        favorite: entry.dropped.favorite,
        imageUrl: entry.imageUrl,
      }));

    expect(summary(parseImportCsv(fixture("raindrop.csv")).entries)).toEqual(
      summary(parseNetscape(fixture("raindrop.html"))),
    );
  });

  it("reads Pocket: pipe separated tags, status and seconds or milliseconds", () => {
    const { profile, entries } = parseImportCsv(fixture("pocket-handwritten.csv"));

    expect(profile).toBe("pocket");
    expect(entries).toEqual([
      {
        url: "https://example.com/p1",
        title: "Pocket one",
        tags: ["rust", "web"],
        folders: [],
        addedAt: at(1700000000),
        status: "inbox",
        dropped: {},
      },
      {
        url: "https://example.com/p2",
        title: "Pocket two",
        tags: [],
        folders: [],
        addedAt: at(1700000100),
        status: "archived",
        dropped: {},
      },
      {
        url: "https://example.com/p3",
        title: "Pocket, three",
        tags: ["single"],
        folders: [],
        addedAt: at(1700000200),
        dropped: {},
      },
    ]);
  });

  it("reads Instapaper: JSON tags, Archive, Unread, Starred and named folders", () => {
    const { profile, entries } = parseImportCsv(fixture("instapaper-handwritten.csv"));

    expect(profile).toBe("instapaper");
    expect(
      entries.map(({ url, tags, folders, status, dropped, description }) => ({
        url,
        tags,
        folders,
        status,
        dropped,
        description,
      })),
    ).toEqual([
      {
        url: "https://example.com/i1",
        tags: ["a", "b"],
        folders: [],
        status: "inbox",
        dropped: {},
        description: "A selected quote",
      },
      {
        url: "https://example.com/i2",
        tags: [],
        folders: [],
        status: "archived",
        dropped: {},
        description: undefined,
      },
      {
        url: "https://example.com/i3",
        tags: ["c"],
        folders: [],
        status: "inbox",
        dropped: { favorite: true },
        description: undefined,
      },
      {
        url: "https://example.com/i4",
        tags: [],
        folders: ["Reading list"],
        status: "inbox",
        dropped: {},
        description: undefined,
      },
      {
        url: "https://example.com/i5",
        tags: [],
        folders: [],
        status: "inbox",
        dropped: {},
        description: undefined,
      },
    ]);
    expect(entries[0]?.addedAt).toEqual(at(1700000000));
  });

  it("reads Readwise: list tags, location, skips the feed and ignores an invalid date", () => {
    const { profile, entries } = parseImportCsv(fixture("readwise-handwritten.csv"));

    expect(profile).toBe("readwise");
    expect(
      entries.map(({ url, tags, status, addedAt }) => ({ url, tags, status, addedAt })),
    ).toEqual([
      {
        url: "https://example.com/r1",
        tags: ["python", "web dev"],
        status: "inbox",
        addedAt: new Date("2026-03-04T10:30:00Z"),
      },
      {
        url: "https://example.com/r2",
        tags: [],
        status: "archived",
        addedAt: new Date("2026-03-05"),
      },
      { url: "https://example.com/r4", tags: ["x"], status: "inbox", addedAt: undefined },
    ]);
  });

  it("reads the generic profile with BOM, CRLF, quoted tags, folder paths and ISO dates", () => {
    const { profile, entries } = parseImportCsv(fixture("generic.csv"));

    expect(profile).toBe("generic");
    expect(entries).toEqual([
      {
        url: "https://example.com/g1",
        title: "Generic one",
        note: "A note",
        tags: ["a", "b"],
        folders: ["a", "b"],
        addedAt: at(1700000000),
        status: "read",
        dropped: {},
      },
      {
        url: "https://example.com/g2",
        title: "Generic two",
        tags: [],
        folders: [],
        addedAt: new Date("2026-01-02T03:04:05Z"),
        dropped: {},
      },
      {
        url: "https://example.com/g3",
        tags: [],
        folders: [],
        addedAt: at(1700000000),
        status: "archived",
        dropped: {},
      },
    ]);
  });

  it("accepts an unknown header as long as it has a url column", () => {
    const { profile, entries } = parseImportCsv(fixture("custom-columns.csv"));

    expect(profile).toBe("generic");
    expect(entries).toEqual([
      { url: "https://example.com/cc", tags: [], folders: [], dropped: {} },
    ]);
  });

  it("refuses a CSV without a url column", () => {
    expect(() => parseImportCsv(fixture("unknown-header.csv"))).toThrow(
      expect.objectContaining({ code: "import_unrecognized" }),
    );
  });
});
