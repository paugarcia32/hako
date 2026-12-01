# 02 · Sliding hover, rolling counters, archive

Prototype: `02-sliding-hover-counters-archive.html`. Where: every item list (Inbox, All, Archive, projects, tags, smart views) and the sidebar.

## Sliding hover

- Each list and the sidebar have **one** highlight element instead of per-row `:hover` backgrounds. It moves to the hovered row or item with `transform` over `duration-base`.
- In the sidebar it rests on the active page when the pointer leaves the group.
- In lists it follows `j`/`k` too. When moved by keyboard it adds the cursor ring (`inset 0 0 0 1px border-strong`), exactly the existing keyboard-cursor style.
- Leaving the list hides it (`duration-fast` fade), unless the keyboard cursor is active.

## Selection

- Checkboxes fade in on row hover or cursor (`duration-fast`) and stay visible on every row while anything is selected.
- Selecting swaps the toolbar hint row for the selection bar ("2 selected · Archive · Move to project… · Clear"): cross-fade plus a 4 px rise, both in one grid cell so nothing below moves.
- Selected rows are `accent-soft` (existing rule).

## Rolling counters

- Every count that changes because of an action rolls: the sidebar counts, the page header "N items", the "N selected" in the bar. See *Rolling number*.
- Digits slide `duration-base`; only changed digits move; a digit slot that appears or disappears (10 → 8) animates its width.

## Archive

1. Rows fold to 0 height and fade (`duration-base`); rows below close up. See *Row fold*.
2. Inbox count rolls down, Archive count rolls up, at the same time.
3. Toast rises 8 px and fades in: "Archived 2 items" + **Undo** (`z`).
4. Undo unfolds the rows (they re-enter folded and open on the next frame) and rolls the counts back.
5. If the keyboard cursor was on an archived row, it moves to the next visible row.

## Build notes

- Sidebar: `apps/web/src/components/layout/sidebar.tsx`, `SidebarItem`. Lists: `ItemRow` in `apps/web`.
- The highlight must not cover selected rows' `accent-soft`; put it behind row content.
