import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "../../lib/use-media-query.js";

type Props = {
  src: string;
  progress: number;
  done: boolean;
};

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function drawDither(canvas: HTMLCanvasElement, image: HTMLImageElement, progress: number) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = width;
  canvas.height = height;
  // Blocks get finer as the bytes arrive: 16 px at the start, 2 px at the end.
  const block = Math.max(2, Math.round(16 - 14 * progress));
  const cols = Math.ceil(width / block);
  const rows = Math.ceil(height / block);
  const sample = document.createElement("canvas");
  sample.width = cols;
  sample.height = rows;
  const sampled = sample.getContext("2d");
  const ctx = canvas.getContext("2d");
  if (!sampled || !ctx) return;
  const scale = Math.max(cols / image.naturalWidth, rows / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  sampled.drawImage(image, (cols - w) / 2, (rows - h) / 2, w, h);
  const pixels = sampled.getImageData(0, 0, cols, rows).data;
  const style = getComputedStyle(canvas);
  ctx.fillStyle = style.getPropertyValue("--bg-hover");
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = style.getPropertyValue("--text-primary");
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const i = (y * cols + x) * 4;
      const light =
        (0.2126 * (pixels[i] ?? 0) +
          0.7152 * (pixels[i + 1] ?? 0) +
          0.0722 * (pixels[i + 2] ?? 0)) /
        255;
      const threshold = ((bayer[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16;
      if (light < threshold) ctx.fillRect(x * block, y * block, block, block);
    }
  }
}

// A monochrome ordered dither of the image being uploaded; the real image fades in over it at the end.
export function DitherPreview({ src, progress, done }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement>();
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    const img = new Image();
    img.onload = () => setImage(img);
    img.src = src;
  }, [src]);

  useEffect(() => {
    if (canvas.current && image && !reduced) drawDither(canvas.current, image, progress);
  }, [image, progress, reduced]);

  return (
    <div className="relative h-48 w-full border-b bg-hover">
      {!reduced && <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />}
      {done && (
        <img src={src} alt="" className="absolute inset-0 size-full animate-reveal object-cover" />
      )}
    </div>
  );
}
