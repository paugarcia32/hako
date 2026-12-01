# 03 · Board card to detail panel

Prototype: `03-board-card-to-panel.html`. Where: board view, opening an item into the detail `SidePanel`.

## Open (card with a preview image)

1. The card's preview lifts out and flies to the cover slot at the top of the panel, changing position, size and corner radius (card top corners → `rounded-md` 8 px): `duration-slow`, `ease-out`.
2. Meanwhile the panel fades in and slides 8 px from the right (`duration-base`).
3. Panel content rises 4 px and fades in, in short steps: cover, then title block (+40 ms), tags (+60 ms), text (+80 ms).
4. When the flight lands, the real cover replaces the moving copy.

- The card stays where it was, showing the keyboard-cursor ring. Nothing else on the board moves.
- Cards without a preview (PDF without thumbnail, feed item, tweet) don't fly: the panel just fades in.

## Close (Esc, ×)

- The reverse: the cover flies back into its card (`duration-slow`), the panel fades out (`duration-base`).
- Focus returns to the card that opened the panel.

## Build notes

- Use the View Transitions API (`view-transition-name` on the card preview and the panel cover) where supported; fall back to a manual FLIP of a cloned element.
- Prototype assumption: the panel overlays the board's right side. If the board reflows to fewer columns when the panel opens, run the reflow after the flight, never at the same time.
- New token used: `duration-slow`. Reduced motion: no flight, instant panel.
