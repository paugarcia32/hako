import type { ImportFolder } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { countImportFolders, importFolderMappings } from "./import-folder-mapping.js";

const folders: ImportFolder[] = [
  { name: "Rust", count: 4, existingProject: true, children: [] },
  {
    name: "Homelab",
    count: 6,
    children: [{ name: "Storage  pools", count: 2, children: [] }],
  },
];

describe("countImportFolders", () => {
  it("counts every folder of the tree", () => {
    expect(countImportFolders(folders)).toBe(3);
    expect(countImportFolders([])).toBe(0);
  });
});

describe("importFolderMappings", () => {
  it("makes top-level folders projects and deeper ones tags", () => {
    expect(importFolderMappings(folders, "projects", 10)).toEqual([
      { from: "Rust", targets: [{ kind: "project", name: "Rust", existingProject: true }] },
      { from: "Homelab", targets: [{ kind: "project", name: "Homelab", existingProject: false }] },
      {
        from: "Homelab / Storage  pools",
        targets: [
          { kind: "project", name: "Homelab", existingProject: false },
          { kind: "tag", name: "Storage pools", existingProject: false },
        ],
      },
    ]);
  });

  it("makes every folder of the path a tag", () => {
    const mappings = importFolderMappings(folders, "tags", 10);
    expect(mappings[2]?.targets.map((target) => target.name)).toEqual(["Homelab", "Storage pools"]);
    expect(mappings.every((mapping) => mapping.targets.every((t) => t.kind === "tag"))).toBe(true);
  });

  it("keeps nothing when folders are ignored", () => {
    const mappings = importFolderMappings(folders, "ignore", 10);
    expect(mappings.every((mapping) => mapping.targets.length === 0)).toBe(true);
  });

  it("stops at the limit", () => {
    expect(importFolderMappings(folders, "tags", 2)).toHaveLength(2);
  });
});
