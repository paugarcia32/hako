# 04 · Drop files to upload

Prototypes: `04-drop-to-upload-board.html`, `04-drop-to-upload-list.html`. Where: dragging files anywhere over the app window (feature: File upload). Saves to the page context, like quick add.

## Dragging over the window

- The main area fades (`duration-fast`) into a drop zone inset 16 px: `bg-surface`, 1 px dashed `border-control`, `rounded-lg`.
- A faint dot grid (`text-faint` dots, 12 px apart) fills it. Dots within 140 px of the pointer darken to `text-secondary` (a radial mask that follows the pointer).
- Centre label: upload icon, "Drop to save to Inbox" (or the page context: "Drop to save to hako"), and "PDF, images, Markdown or text · up to 50 MB each".
- Leaving the window fades it out. Count `dragenter`/`dragleave` so children don't make it flicker.

## Dropping

- **Board**: new cards enter first in the grid (fade + 4 px rise); the other cards slide to their new slots with a FLIP (`duration-slow`) instead of jumping.
- **List**: new rows unfold at the top of "Today" (0 → 36 px + fade, `duration-base`); the list below eases down. Several files enter 120 ms apart.
- Unsupported files: nothing enters for them; a toast says what was skipped and why ("Skipped report.zip · only PDF, images, Markdown or text").

## Each upload

1. **Uploading**: the file name in `mono-xs`, `text-tertiary`, plus "Uploading · 1.2 of 2.4 MB". Progress is a 2 px line (`ProgressBar`): under the card body on the board, along the bottom edge of the row in the list.
2. **Processing**: the line fades out; the pending state takes over (see 05): "Extracting text…" or "Reading image…".
3. **Done**: the title fades in replacing the file name; meta becomes "PDF · 12 pages", "Image · 4032 × 2520", "Markdown · 1,240 words".

## Image reveal (board only)

- While bytes arrive, the preview shows a monochrome ordered dither (`text-primary` on `bg-hover`), its blocks getting finer as progress grows. At the end the real image fades in over it (`duration-slow`).
- The list has no thumbnails, so images behave like any file there.
- Reduced motion: no dither, the image simply appears.

## Build notes

- Progress colour: `text-tertiary` fill on `bg-hover`; reuse `ProgressBar` from `@hako/ui` and match it if it differs.
- New token used: `duration-slow`.
