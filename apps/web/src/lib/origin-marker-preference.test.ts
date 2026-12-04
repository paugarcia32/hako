import { describe, expect, it } from "vitest";
import { parseOriginMarkerPreference, showsOriginMarker } from "./origin-marker-preference.js";

describe("parseOriginMarkerPreference", () => {
  it("shows every marker unless a valid choice was stored", () => {
    const all = { extension: true, agents: true };
    expect(parseOriginMarkerPreference(null)).toEqual(all);
    expect(parseOriginMarkerPreference("not json")).toEqual(all);
    expect(parseOriginMarkerPreference('{"extension":"no"}')).toEqual(all);
    expect(parseOriginMarkerPreference('{"extension":false,"agents":true}')).toEqual({
      extension: false,
      agents: true,
    });
  });
});

describe("showsOriginMarker", () => {
  it("hides the extension and agents separately", () => {
    const noExtension = { extension: false, agents: true };
    expect(showsOriginMarker(noExtension, "Browser extension")).toBe(false);
    expect(showsOriginMarker(noExtension, "research-bot")).toBe(true);
    const noAgents = { extension: true, agents: false };
    expect(showsOriginMarker(noAgents, "Browser extension")).toBe(true);
    expect(showsOriginMarker(noAgents, "research-bot")).toBe(false);
    expect(showsOriginMarker({ extension: true, agents: true }, undefined)).toBe(false);
  });
});
