import { describe, expect, it } from "vitest";
import { UpdateItemInput } from "./update-item-input.js";

describe("UpdateItemInput", () => {
  it("keeps projectId null apart from an omitted projectId", () => {
    expect(UpdateItemInput.parse({ projectId: null })).toEqual({ projectId: null });
    expect(UpdateItemInput.parse({ title: " Hi " })).toEqual({ title: "Hi" });
  });

  it.each([[{ title: "" }], [{ status: "deleted" }], [{ projectId: "" }], [{ tags: [" "] }]])(
    "rejects %j",
    (input) => {
      expect(UpdateItemInput.safeParse(input).success).toBe(false);
    },
  );
});
