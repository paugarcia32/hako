# SidePanel

Right-hand item detail that keeps the list visible. Props: `crumb` (where the item lives), `actions` (IconButtons), `onClose`, `footer`, `width` (default `panel-width`), children.

Inside, in this order: title (`.hk-panel-title`, 20px 600, editable in place), domain + link to the original, a property list (`<dl class="hk-props">`: Project, Tags with suggested ones, Status, Type, Added, Origin, Fetch), notes (`.hk-note`; agent notes carry the OriginMarker), then the reader (Prose). Esc closes.
