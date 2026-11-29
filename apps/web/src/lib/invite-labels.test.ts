import type { Invite } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { inviteStatusText } from "./invite-labels.js";

const now = new Date("2026-11-29T12:00:00.000Z");
const base: Invite = {
  id: "i1",
  role: "user",
  status: "pending",
  createdAt: "2026-11-28T12:00:00.000Z",
  expiresAt: "2026-12-05T12:00:00.000Z",
};

describe("inviteStatusText", () => {
  it("says until when a pending invite works, who used one, and when one expired", () => {
    expect(inviteStatusText(base, now)).toMatch(/^Open until /);
    expect(inviteStatusText({ ...base, status: "used", usedByEmail: "ana@example.com" }, now)).toBe(
      "Used by ana@example.com",
    );
    expect(inviteStatusText({ ...base, status: "used" }, now)).toBe("Used");
    expect(inviteStatusText({ ...base, status: "expired" }, now)).toMatch(/^Expired /);
  });
});
