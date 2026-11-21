import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseNetscape } from "./parse-netscape.js";

const fixture = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

const at = (seconds: number) => new Date(seconds * 1000);

describe("parseNetscape", () => {
  it("reads a Chrome export: toolbar is a container, nesting, empty title, seconds and ms", () => {
    expect(parseNetscape(fixture("chrome.html"))).toEqual([
      {
        url: "https://example.com/toolbar",
        title: "Toolbar & Co",
        tags: [],
        folders: [],
        addedAt: at(1795258000),
        dropped: {},
      },
      {
        url: "https://example.com/untitled",
        tags: [],
        folders: [],
        addedAt: at(1795258100),
        dropped: {},
      },
      {
        url: "https://example.com/upc/one",
        title: "UPC one",
        tags: [],
        folders: ["UPC"],
        addedAt: at(1795258400),
        dropped: {},
      },
      {
        url: "https://example.com/upc/sub/two",
        title: "Sub two",
        tags: [],
        folders: ["UPC", "Sub"],
        addedAt: at(1795258700),
        dropped: {},
      },
      {
        url: "https://example.com/upc/three",
        title: "UPC three",
        tags: [],
        folders: ["UPC"],
        dropped: {},
      },
      {
        url: "https://example.com/root",
        title: "Root link",
        tags: [],
        folders: [],
        addedAt: at(1795259000),
        dropped: {},
      },
    ]);
  });

  it("never uses the ICON data URI as the image", () => {
    const entries = parseNetscape(fixture("chrome.html"));
    expect(entries.every((entry) => entry.imageUrl === undefined)).toBe(true);
  });

  it("reads a Firefox export: smart bookmarks skipped, containers, tags, entities, DD", () => {
    expect(parseNetscape(fixture("firefox.html"))).toEqual([
      {
        url: "https://example.com/help",
        title: "Help and Tutorials",
        tags: ["help", "firefox"],
        folders: ["Mozilla Firefox"],
        addedAt: at(1795000001),
        dropped: {},
      },
      {
        url: "https://example.com/toolbar-one",
        title: "Toolbar one",
        note: "Keep this one for later",
        tags: [],
        folders: [],
        addedAt: at(1795000020),
        dropped: {},
      },
      {
        url: "https://example.com/unfiled?a=1&b=2",
        title: "Unfiled <page>",
        tags: ["one", "two", "three"],
        folders: [],
        addedAt: at(1795000050),
        dropped: {},
      },
    ]);
  });

  it("reads a Raindrop export: Unsorted has no folder, UI/UX stays whole, cover, favorite, highlights", () => {
    expect(parseNetscape(fixture("raindrop.html"))).toEqual([
      {
        url: "https://example.com/a",
        title: "Ben Davis - dev & youtuber",
        note: "First note",
        imageUrl: "https://example.com/a.png",
        tags: ["SWE"],
        folders: [],
        addedAt: at(1793016968),
        dropped: {},
      },
      {
        url: "https://example.com/b",
        title: "Second link",
        tags: [],
        folders: [],
        addedAt: at(1793017000),
        dropped: { favorite: true },
      },
      {
        url: "https://example.com/c",
        title: "Docs home",
        note: "Highlighted page",
        imageUrl: "https://example.com/c.png",
        tags: ["docs", "SWE"],
        folders: ["Documentation"],
        addedAt: at(1793017200),
        dropped: { highlights: 2 },
      },
      {
        url: "https://example.com/d",
        title: 'Design "systems"',
        tags: ["design"],
        folders: ["UI/UX"],
        addedAt: at(1793017400),
        dropped: {},
      },
    ]);
  });

  it("reads linkding: TOREAD, archived tag, private, notes and description", () => {
    expect(parseNetscape(fixture("linkding.html"))).toEqual([
      {
        url: "https://example.com/unread",
        title: "Unread page",
        note: "My own note",
        description: "A description from the page",
        tags: ["python", "web"],
        folders: [],
        status: "inbox",
        addedAt: at(1700000000),
        dropped: {},
      },
      {
        url: "https://example.com/archived",
        title: "Archived page",
        note: "Plain description only",
        tags: ["tools"],
        folders: [],
        status: "archived",
        addedAt: at(1700000100),
        dropped: { private: true },
      },
      {
        url: "https://example.com/plain",
        title: "Plain page",
        tags: [],
        folders: [],
        addedAt: at(1700000200),
        dropped: {},
      },
    ]);
  });

  it("keeps non-http links and drops anchors without a link", () => {
    const entries = parseNetscape(
      '<DL><p><DT><A HREF="ftp://example.com/f">FTP</A><DT><A NAME="x">No link</A><DD>orphan</DL>',
    );
    expect(entries.map((entry) => entry.url)).toEqual(["ftp://example.com/f"]);
    expect(entries[0]?.note).toBeUndefined();
  });

  it("strips a BOM and returns nothing for a file with only empty folders", () => {
    expect(parseNetscape("﻿<DL><p><DT><H3>Empty</H3><DL><p></DL><p></DL>")).toEqual([]);
  });

  it("does not give a folder's description to the link before it", () => {
    const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<DL><p>
    <DT><A HREF="https://example.com/a">A</A>
    <DT><H3>Folder</H3>
    <DD>About this folder
    <DL><p>
        <DT><A HREF="https://example.com/b">B</A>
        <DD>Note for B
    </DL><p>
</DL><p>`;

    expect(parseNetscape(html)).toEqual([
      { url: "https://example.com/a", title: "A", tags: [], folders: [], dropped: {} },
      {
        url: "https://example.com/b",
        title: "B",
        note: "Note for B",
        tags: [],
        folders: ["Folder"],
        dropped: {},
      },
    ]);
  });
});
