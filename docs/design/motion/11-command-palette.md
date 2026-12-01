# 11 · Command palette

Prototype: `11-command-palette.html`. Where: `CommandPalette` in `@hako/ui` (cmdk) and its use in `apps/web`.

## Open (⌘K / Ctrl+K, or the sidebar search button)

- Scrim fades in; the palette fades in and settles from 0.98 scale and 4 px higher (`duration-base`). The input has focus immediately.

## Close (Esc on an empty query, ⌘K again, click outside, running a command)

- Faster than opening: `duration-fast`, fade and shrink to 0.98, no drop. Leaving feels quicker than arriving.
- Esc with text in the input clears it first.

## Inside

- Selection: one `bg-hover` pill slides between results (`duration-base`) following arrows or pointer; the list scrolls to keep it in view. See *Sliding highlight*.
- Typing: the results box animates its height (`duration-base`) instead of jumping; matched characters render `text-primary` + semibold.
- No match: one line, "No commands match "xyz".", plus "Enter to search all items instead".
- Footer: `↑↓ move · ↵ run · Esc close` with `Kbd`.

## After a command

- The palette closes first, then the page responds: a new page title fades in from 4 px, the theme switches, a dialog opens, or a toast confirms.

## Build notes

- Keep cmdk for filtering and keyboard; add the pill and the height animation around it.
- Reduced motion: instant open/close, no pill slide, no height animation.
