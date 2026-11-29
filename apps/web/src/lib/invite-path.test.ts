import { describe, expect, it } from "vitest";
import { inviteTokenOf } from "./invite-path.js";

describe("inviteTokenOf", () => {
  it("reads the token of an invite link", () => {
    expect(inviteTokenOf("/invite/abc_DEF-123")).toBe("abc_DEF-123");
    expect(inviteTokenOf("/invite/abc/")).toBe("abc");
  });

  it("ignores every other path", () => {
    expect(inviteTokenOf("/")).toBeUndefined();
    expect(inviteTokenOf("/invite/")).toBeUndefined();
    expect(inviteTokenOf("/invite/a/b")).toBeUndefined();
    expect(inviteTokenOf("/settings/invite/abc")).toBeUndefined();
  });
});
