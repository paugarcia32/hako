import { describe, expect, it } from "vitest";
import { CreateProjectInput } from "./create-project-input.js";
import { DeleteProjectQuery } from "./delete-project-query.js";
import { pickProjectColor } from "./pick-project-color.js";
import { UpdateProjectInput } from "./update-project-input.js";

describe("project inputs", () => {
  it("accepts palette colors and known icons", () => {
    expect(
      CreateProjectInput.parse({ name: " Infra ", color: "teal", icon: "code", description: "x" }),
    ).toEqual({ name: "Infra", color: "teal", icon: "code", description: "x" });
  });

  it.each([
    [{ name: "A", color: "red" }],
    [{ name: "A", icon: "unicorn" }],
    [{ name: "A", description: "x".repeat(501) }],
  ])("rejects %j", (input) => {
    expect(CreateProjectInput.safeParse(input).success).toBe(false);
    expect(UpdateProjectInput.safeParse(input).success).toBe(false);
  });

  it("deletes keeping the items unless told otherwise", () => {
    expect(DeleteProjectQuery.parse({})).toEqual({ items: "keep" });
    expect(DeleteProjectQuery.safeParse({ items: "move" }).success).toBe(false);
  });
});

describe("pickProjectColor", () => {
  it("picks the least used color, never neutral, palette order on ties", () => {
    expect(pickProjectColor([])).toBe("slate");
    expect(pickProjectColor(["slate"])).toBe("teal");
    expect(pickProjectColor(["neutral", "slate", "teal"])).toBe("sky");
    expect(pickProjectColor(["slate", "teal", "sky", "rose", "sand", "moss", "slate"])).toBe(
      "teal",
    );
  });
});
