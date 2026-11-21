import { createCanvas } from "@napi-rs/canvas";
import { afterAll, describe, expect, it } from "vitest";
import { createOcrEngine } from "./create-ocr-engine.js";

function printed(words: string): Uint8Array {
  const canvas = createCanvas(600, 160);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 600, 160);
  ctx.fillStyle = "#000000";
  ctx.font = "48px sans-serif";
  ctx.fillText(words, 40, 90);
  return new Uint8Array(canvas.toBuffer("image/png"));
}

describe("createOcrEngine", () => {
  const engine = createOcrEngine({ langs: ["eng"] });
  afterAll(() => engine.close());

  it("reads printed text from a PNG without any network access", async () => {
    const text = await engine.recognize(printed("HAKO TEST"));
    expect(text.replace(/\s+/g, " ").toUpperCase()).toContain("HAKO TEST");
  }, 120_000);

  it("gives up on a read over its time budget, and the next read still works", async () => {
    await expect(engine.recognize(printed("SLOW"), { timeoutMs: 1 })).rejects.toMatchObject({
      code: "ocr_timeout",
    });
    const text = await engine.recognize(printed("AFTER"));
    expect(text.toUpperCase()).toContain("AFTER");
  }, 120_000);
});
