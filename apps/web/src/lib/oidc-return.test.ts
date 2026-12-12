import { describe, expect, it } from "vitest";
import { oidcErrorIn, oidcReturnUrl } from "./oidc-return.js";

describe("oidcErrorIn", () => {
  it("explains the codes a user can act on and never shows an unknown one", () => {
    expect(oidcErrorIn("")).toBeUndefined();
    expect(oidcErrorIn("?q=rust")).toBeUndefined();
    expect(oidcErrorIn("?error=signup_disabled")).toContain("ask an admin");
    expect(oidcErrorIn("?error=call-this-number")).toBe("Single sign-on failed. Try again.");
  });
});

describe("oidcReturnUrl", () => {
  it("keeps the page and drops an earlier error", () => {
    expect(
      oidcReturnUrl("https://h.example.com/share?url=a&error=access_denied&error_description=x"),
    ).toBe("https://h.example.com/share?url=a");
  });
});
