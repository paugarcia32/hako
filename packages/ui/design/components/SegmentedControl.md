# SegmentedControl

Pill-shaped single choice among 2–4 peers. `options: [{value, label?, icon?, count?, ariaLabel?}]`, `value` / `defaultValue`, `onChange`, `label` (group name), `size`. Arrow keys move the selection.

Use it for the status filter (Inbox / Read / Archived, with icons and counts), the List ↔ Board switch (icon-only, `sm`), and Light / Dark / System in settings. The selected segment is `bg-raised` on the `bg-hover` track: no accent.
