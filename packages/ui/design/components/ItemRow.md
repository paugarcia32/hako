# ItemRow

One item in list view, about 36px high. Pass `item` `{type, title, url, domain, favicon?, tags[], project?{name,color}, status, date, fetch, fetchError?, origin, agent?}`, plus `selected`, `focused` (keyboard cursor), `showStatus`, `maxTags`, `onSelect`, `onOpen`, `onAction(id, item)`, `actions`.

- Order, left to right: favicon/type (swaps to the checkbox on hover, focus or selection), title, domain, then agent marker, tags, project, status, fetch state, date.
- Unread titles are 500 `text-primary`; read ones drop to 400 `text-secondary`.
- `pending` shows the URL in mono `text-tertiary` and updates in place (title, domain and favicon fade in) when the fetch finishes.
- Hover or `j`/`k` focus reveals quick actions over the date: mark read `r`, archive `e`, move `m`, tag `t`, delete. Selection uses `accent-soft`.
