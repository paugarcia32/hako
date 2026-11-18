# Button

Buttons for commands. Pass `variant` (`primary` | `secondary` | `ghost` | `danger` | `link`), `size` (`md` 32px | `sm` 26px), optional `icon`, `iconRight`, `kbd` and `loading`; children are the label.

- **Primary** is the accent pill. Use it at most once per screen area, for the thing the area is for ("Add item", "Subscribe", "Create key").
- **Secondary** (outline) for the other real commands next to it ("Import", "Sort").
- **Ghost** for toolbar and inline actions; **danger** for delete / revoke, always behind a confirm; **link** for the accent text action in toasts ("Undo").
- Labels: sentence case, verb first, no trailing punctuation. Show the shortcut with `kbd` when one exists.
- Icons are 16px (14px at `sm`) and inherit the text color.
