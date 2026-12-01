# 06 · Reorder projects

Prototype: `06-reorder-projects.html`. Where: the projects page (`apps/web/src/pages/projects-page.tsx`) and the Projects section of the sidebar (plan 09: reorder).

## Drag

- Handle: the six-dot grip at the start of the row, visible on row hover or focus.
- Pick up: the row lifts to `bg-surface` + `shadow-float` (the only time a row has a shadow, because it really floats). It follows the pointer exactly, with no easing or lag, and can't leave the list.
- While dragging: when the dragged row's centre passes a neighbour's midpoint, that neighbour slides out of the way (`duration-base`).
- Drop: the row settles into its slot from where it was released (`duration-base`); its shadow fades as it lands.
- The sidebar's project list reorders at the same moment with the same slide (FLIP).

## Menu and keyboard

- Row menu "Move up" / "Move down" (disabled at the ends) and `Alt+↑` / `Alt+↓` on the handle use the same slide.
- Keyboard drag on the handle: `Space` picks up (row lifts + cursor ring), arrows move one slot, `Space` drops, `Esc` puts it back where it started.
- Every step is announced in a live region: "infra picked up…", "infra moved to position 1 of 4", "Reorder cancelled".

## Build notes

- Pointer events with pointer capture on the handle (not HTML5 drag and drop) so it works with touch.
- Optimistic order; roll back with the same slide if `PUT /api/projects/order` fails.
- Undo: plan 09 defines the inverse of `project.reordered`; a toast with Undo is optional (not in the prototype).
- Reduced motion: no slides; the lifted style still shows while dragging.
