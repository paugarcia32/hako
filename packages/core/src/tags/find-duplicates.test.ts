import type { TagStatus } from "@hako/db";
import { describe, expect, it } from "vitest";
import { tagAliases } from "./aliases.js";
import { aliasIndex, duplicateReason, findDuplicates } from "./find-duplicates.js";
import type { DuplicateCandidate } from "./models/duplicate-candidate.js";

function tag(
  id: string,
  name: string,
  itemCount = 1,
  status: TagStatus = "confirmed",
  createdAt = 0,
): DuplicateCandidate {
  return { id, name, itemCount, status, createdAt: new Date(createdAt) };
}

const pairs = (tags: DuplicateCandidate[]) =>
  findDuplicates(tags, [], tagAliases).map((d) => [d.from.name, d.to.name, d.reason]);

describe("duplicateReason", () => {
  const index = aliasIndex(tagAliases);

  it.each([
    ["k8s", "kubernetes", "alias"],
    ["kube", "K8S", "alias"],
    ["postgres", "psql", "alias"],
    ["Machine Learning", "ml", "alias"],
    ["docker2", "docker", "normalized"],
    ["web-dev", "webdev", "normalized"],
    ["Home Lab", "home_lab", "normalized"],
    ["container", "containers", "plural"],
    ["box", "boxes", "plural"],
    ["kubernets", "kubernetes", "typo"],
    ["javscript", "javascript", "typo"],
    ["sqlite", "sqlight", undefined],
    ["dockr", "docker", undefined],
    ["rust", "ruby", undefined],
    ["go", "rust", undefined],
    ["2024", "2025", undefined],
  ])("%s / %s → %s", (a, b, reason) => {
    expect(duplicateReason(a, b, index)).toBe(reason);
  });

  it("finds typos in shorter names when asked to, as the picker does", () => {
    expect(duplicateReason("dockr", "docker", index, 5)).toBe("typo");
  });
});

describe("findDuplicates", () => {
  it("points from the tag with fewer items to the one with more", () => {
    expect(pairs([tag("a", "docker", 1), tag("b", "docker2", 5)])).toEqual([
      ["docker", "docker2", "normalized"],
    ]);
  });

  it("breaks ties by confirmed over suggested, then by age", () => {
    expect(
      pairs([tag("a", "docker2", 1, "confirmed"), tag("b", "docker", 1, "suggested")]),
    ).toEqual([["docker", "docker2", "normalized"]]);
    expect(
      pairs([tag("a", "docker2", 1, "confirmed", 5), tag("b", "docker", 1, "confirmed", 1)]),
    ).toEqual([["docker2", "docker", "normalized"]]);
  });

  it("gives a tag one pair per partner and lets it have several partners", () => {
    expect(pairs([tag("a", "docker", 3), tag("b", "docker2"), tag("c", "dockers")])).toEqual([
      ["docker2", "docker", "normalized"],
      ["dockers", "docker", "plural"],
      ["dockers", "docker2", "plural"],
    ]);
  });

  it("leaves out dismissed pairs in either order", () => {
    const tags = [tag("a", "docker", 2), tag("b", "docker2")];

    expect(findDuplicates(tags, [{ tagAId: "a", tagBId: "b" }], tagAliases)).toEqual([]);
  });
});

describe("tagAliases", () => {
  it("never lists an alias under two canonical names", () => {
    const seen = new Map<string, string>();
    for (const [canonical, aliases] of Object.entries(tagAliases)) {
      for (const name of [canonical, ...aliases]) {
        const key = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
        expect(seen.get(key) ?? canonical, `${name} is under ${seen.get(key)}`).toBe(canonical);
        seen.set(key, canonical);
      }
    }
  });
});
