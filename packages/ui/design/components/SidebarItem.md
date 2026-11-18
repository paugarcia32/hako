# SidebarItem

One navigation entry: `icon` (14px) or `dot` (a project color token), `label`, `count`, `unread` (count in text-primary medium), `active`, `href` or `onClick`, `spin` for the activity item.

- Sits on `bg-app`. Hover and active both use `bg-hover`; active also turns the label `text-primary` 500. No accent in the sidebar.
- Counts are `text-xs` `text-tertiary`, tabular. Feeds show **unread** counts as `unread`.
- Projects use their color `dot`; tags use the `tag` icon; feeds the `rss` icon.
