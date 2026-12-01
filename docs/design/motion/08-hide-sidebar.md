# 08 · Hide sidebar

Prototype: `08-hide-sidebar.html`. Where: the app shell sidebar (`apps/web/src/components/layout/sidebar.tsx`, `app-shell.tsx`). Feature: collapsible sidebar. Decision: the sidebar hides **completely**; there is no icon-only mode.

## Hide

- Width 240 → 0 px (`duration-base`) while the sidebar's contents drift 24 px left and fade (`duration-fast`), so it reads as sliding away rather than being cropped. The main area widens in the same time.
- The contents keep their 240 px layout while the width shrinks (an inner wrapper of fixed width), so labels never wrap or squeeze.

## Show

- Width 0 → 240 px (`duration-base`); the contents come back from 24 px left and fade in, starting 60 ms later so they arrive with the edge.

## Toggle

- A panel icon button that rides on the sidebar's right edge; when hidden it rests at the top left of the main area. It is the only visible way back.
- Shortcut: **⌘B** (Ctrl+B on Windows and Linux), registered with `useShortcut`, ignored while typing in a field. A rich-text editor, if one is added, keeps ⌘B for bold while it has focus.
- `aria-expanded` and `aria-controls` on the toggle.

## Behaviour

- Hidden means hidden: the sidebar is `inert` / not focusable and not read by screen readers.
- The state persists between sessions (local preference).
- Reduced motion: instant.
