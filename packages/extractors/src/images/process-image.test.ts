import { ValidationError } from "@hako/errors";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processImage } from "./process-image.js";

async function image(width: number, height: number, format: "png" | "jpeg" | "gif" = "png") {
  const base = sharp({ create: { width, height, channels: 3, background: "#336699" } });
  return new Uint8Array(await base[format]().toBuffer());
}

async function codeOf(work: Promise<unknown>): Promise<string | undefined> {
  try {
    await work;
    return undefined;
  } catch (err) {
    return err instanceof ValidationError ? err.code : "not a ValidationError";
  }
}

describe("processImage", () => {
  it("writes three WebP sizes, never larger than the source", async () => {
    const processed = await processImage(await image(2400, 1200));
    const widths = await Promise.all(
      Object.values(processed.files).map(async (file) => (await sharp(file).metadata()).width),
    );

    expect([processed.width, processed.height]).toEqual([1600, 800]);
    expect(widths).toEqual([1600, 640, 160]);
    expect((await sharp(processed.files.card).metadata()).format).toBe("webp");

    const small = await processImage(await image(300, 200));
    expect((await sharp(small.files.card).metadata()).width).toBe(300);
  });

  it("reads JPEG and GIF, and gives the same hash for the same bytes", async () => {
    const jpeg = await image(400, 300, "jpeg");

    expect((await processImage(jpeg)).sha256).toBe((await processImage(jpeg)).sha256);
    expect((await processImage(await image(400, 300, "gif"))).width).toBe(400);
  });

  it("drops EXIF metadata", async () => {
    const withExif = new Uint8Array(
      await sharp({ create: { width: 400, height: 300, channels: 3, background: "#000" } })
        .jpeg()
        .withExif({ IFD0: { Copyright: "someone", Artist: "camera owner" } })
        .toBuffer(),
    );
    expect((await sharp(withExif).metadata()).exif).toBeDefined();

    const processed = await processImage(withExif);

    expect((await sharp(processed.files.original).metadata()).exif).toBeUndefined();
  });

  it("refuses tracking pixels, icons, SVG and files that are not images", async () => {
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><script>alert(1)</script></svg>',
    );

    expect(await codeOf(processImage(await image(1, 1)))).toBe("image_too_small");
    expect(await codeOf(processImage(await image(64, 64)))).toBe("image_too_small");
    expect(await codeOf(processImage(svg))).toBe("image_unsupported");
    expect(await codeOf(processImage(new TextEncoder().encode("<html></html>")))).toBe(
      "image_unsupported",
    );
  });

  it("refuses files over 10 MB", async () => {
    expect(await codeOf(processImage(new Uint8Array(10 * 1024 * 1024 + 1)))).toBe(
      "image_too_large",
    );
  });
});
