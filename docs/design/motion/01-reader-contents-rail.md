# 01 · Reader contents rail

Prototype: `01-reader-contents-rail.html`. Where: the item page in full-page reader mode (articles, PDFs by page, video transcripts by chapter or timestamp). Not in the 480 px side panel, which has no free margin.

## At rest

- A column of dashes in the right gutter (the reader stays left-aligned, so the free space is on its right from `lg` up), one per heading: 16 px wide for sections (h2), 8 px for subsections (h3), 2 px tall, `rounded-full`, `text-faint` colour (it's a non-text mark).
- The dash of the section being read is `text-primary`. It follows the scroll (scroll spy: the last heading whose top is within 140 px of the top of the reader). At the end of the page, where the last headings can't scroll up to that line, the last section is current. A section clicked in the rail stays current until the user scrolls again (wheel, touch, keys, scrollbar).
- The rail is `position: sticky` inside the gutter. Rows are 8 px tall at rest. It only shows when the text has at least two headings.

## Open

- Trigger: pointer enters the rail, after a **120 ms** hover intent (no open when the pointer just crosses it). Keyboard focus inside the rail opens it at once.
- Each row grows 8 → 32 px and its label fades in from 4 px to the left: `duration-slow`, `ease-out`, row *n* delayed by *n* × `duration-stagger`.
- The dashes fade out (`duration-fast`) as the labels take their place.
- Labels: `text-sm`, `text-secondary`; the current section `text-primary` + medium. Subsections indented 12 px. One line, truncated.

## Inside

- Hover highlight: one `bg-hover` pill (`rounded-md`, 32 px) slides to the hovered row (`duration-base`). With no hover it rests on the current section. See *Sliding highlight* in the README.
- Click: smooth-scroll to the heading (instant with reduced motion); the heading lands 24 px below the top.

## Close

- Pointer leaves: **180 ms** grace, then everything collapses at once (no stagger), rows back to 8 px.
- Blur out of the rail closes it the same way.

## Accessibility

- `<nav aria-label="Contents">` with real links (`href="#…"`), `aria-current="location"` on the current section.
- Reduced motion: no transitions, no stagger, instant scroll.

## Build notes

- New tokens used: `duration-slow`, `duration-stagger`.
- On narrow screens (no gutter) the rail can open as a floating layer (`bg-surface`, `shadow-float`) over the text; not prototyped.
