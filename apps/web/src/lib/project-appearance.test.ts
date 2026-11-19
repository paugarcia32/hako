import { readFileSync } from "node:fs";
import { projectColors, projectIcons } from "@hako/schemas";
import { iconGlyphs } from "@hako/ui";
import { describe, expect, it } from "vitest";
import { z } from "zod";

const Tokens = z.object({
  color: z.object({
    tokens: z.array(
      z.object({ name: z.string(), value: z.object({ light: z.string(), dark: z.string() }) }),
    ),
  }),
});

// Lives in the web app because @hako/ui may not import @hako/schemas.
describe("project appearance", () => {
  it("has a glyph for every project icon except the dot", () => {
    const glyphNames = Object.keys(iconGlyphs);
    expect(projectIcons.filter((icon) => icon !== "dot" && !glyphNames.includes(icon))).toEqual([]);
  });

  it("has a token in both themes for every project color", () => {
    const file = new URL("../../../../packages/ui/design/tokens.json", import.meta.url);
    const { tokens } = Tokens.parse(JSON.parse(readFileSync(file, "utf8"))).color;
    for (const color of projectColors.filter((c) => c !== "neutral")) {
      const token = tokens.find((t) => t.name === `project-${color}`);
      expect(token?.value.light, color).toMatch(/^#/);
      expect(token?.value.dark, color).toMatch(/^#/);
    }
  });
});
