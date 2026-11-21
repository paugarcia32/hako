import { describe, expect, it } from "vitest";
import { currentTimeOf } from "./youtube-player-message.js";

describe("currentTimeOf", () => {
  it("reads the time of an info delivery", () => {
    const data = JSON.stringify({ event: "infoDelivery", info: { currentTime: 472.3 } });
    expect(currentTimeOf(data)).toBe(472.3);
  });

  it.each([
    ["an event without a time", JSON.stringify({ event: "onReady" })],
    ["text that is not JSON", "hello"],
    ["JSON of another shape", JSON.stringify({ foo: 1 })],
    ["a message that is not a string", { event: "infoDelivery" }],
  ])("returns undefined for %s", (_, data) => {
    expect(currentTimeOf(data)).toBeUndefined();
  });
});
