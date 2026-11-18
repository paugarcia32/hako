# ItemCard

One item in board view. Same `item` shape as ItemRow plus `image` and `description`; `selected`, `onOpen`, `expectImage` (reserve the media area while pending).

- Order: media (when there is one) → uppercase type label (with agent / fetch flags on the right) → tags → title (14px 500, up to 3 lines) → description (3 lines) → domain · date · project.
- Bordered, never shadowed; hover darkens the border to `border-strong`. Selected gets an `accent` border.
- Lay cards out in a masonry or `.hk-board` grid with `space-4` gaps; text-only and image cards mix freely.
