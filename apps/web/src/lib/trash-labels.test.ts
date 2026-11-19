import { describe, expect, it } from "vitest";
import { deletedLabel, entryLabel, purgeLabel } from "./trash-labels.js";

const now = new Date("2026-11-19T12:00:00.000Z");
const item = { title: "A long read" };

describe("trash labels", () => {
  it("names a single item by its title and several by their number", () => {
    expect(entryLabel({ itemCount: 1, preview: [item] })).toBe("A long read");
    expect(entryLabel({ itemCount: 8, preview: [item] })).toBe("8 items");
    expect(entryLabel({ itemCount: 12, preview: [item], project: { name: "Infra" } })).toBe(
      "Infra · 12 items",
    );
    expect(entryLabel({ itemCount: 0, preview: [], project: { name: "Infra" } })).toBe("Infra");
  });

  it("says when an entry was deleted and when it goes for good", () => {
    expect(deletedLabel("2026-11-19T11:58:30.000Z", now)).toBe("Deleted 1 min ago");
    expect(purgeLabel("2026-11-20T11:00:00.000Z", now)).toBe("deleted forever in 1 day");
    expect(purgeLabel("2026-12-19T12:00:00.000Z", now)).toBe("deleted forever in 30 days");
    expect(purgeLabel("2026-11-18T12:00:00.000Z", now)).toBe("deleted forever at the next cleanup");
    expect(purgeLabel(undefined, now)).toBeUndefined();
  });
});
