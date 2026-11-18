# CommandPalette

`⌘K` palette that reaches everything. Props: `groups: [{label, items:[{icon, label, hint?, kbd?}]}]`, `query` / `defaultQuery`, `onQueryChange`, `onSelect(item)`, `onClose`, `filter` (false when results come from search), `placeholder`, `emptyText`, `footer`.

Filters as you type; ↑ ↓ move, ↵ runs, Esc closes. Show it centered over `overlay`, about 20% from the top. Groups: Actions ("Add item", "New project"), Go to (views, projects), Items (search matches with their domain as hint).
