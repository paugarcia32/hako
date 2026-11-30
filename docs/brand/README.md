# Brand assets

`icon.svg` is the source for the PWA icons in `apps/web/public` (`apple-touch-icon.png`, `favicon.ico` and `favicon.svg` also live there).

`icon-192.png`, `icon-512.png` and `icon-maskable-512.png` were rasterized from `icon.svg` with sharp, at the target size (no bitmap upscaling), on an opaque `#FAFAFA` background.

- `icon-192.png`, `icon-512.png`: the glyph (its 19.25-unit stroke bounding box) is 75% of the canvas, centered.
- `icon-maskable-512.png`: the glyph is 50% of the canvas, so it stays inside the maskable safe zone (centered circle, radius 40% of the size).
