import { describe, expect, it } from "vitest";
import { isImportFile, routeFileIntake } from "./file-intake-route.js";

const file = (name: string) => new File(["x"], name);

describe("routeFileIntake", () => {
  it.each(["bookmarks.html", "export.HTM", "pocket.csv", "pinboard.json"])(
    "sends %s to the import page",
    (name) => {
      expect(routeFileIntake([file(name)])).toMatchObject({ kind: "import" });
    },
  );

  it("sends a PDF to the add file dialog", () => {
    expect(routeFileIntake([file("paper.pdf")])).toMatchObject({ kind: "file" });
  });

  it("prefers the bookmarks file when several are dropped", () => {
    const route = routeFileIntake([file("paper.pdf"), file("bookmarks.html")]);
    expect(route?.kind).toBe("import");
    expect(route?.file.name).toBe("bookmarks.html");
  });

  it("refuses what Hako can't read and ignores an empty drop", () => {
    expect(routeFileIntake([file("movie.mkv")])).toMatchObject({ kind: "unsupported" });
    expect(routeFileIntake([])).toBeUndefined();
  });
});

describe("isImportFile", () => {
  it("looks at the extension only", () => {
    expect(isImportFile(file("notes.md"))).toBe(false);
    expect(isImportFile(file("data.csv"))).toBe(true);
  });
});
