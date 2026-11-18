import { IconButton } from "@hako/ui";

export const Toolbar = () => (
  <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
    <IconButton icon="list" label="List view" active />
    <IconButton icon="board" label="Board view" />
    <IconButton icon="filter" label="Filters" />
    <IconButton icon="more" label="More actions" />
  </div>
);

export const Small = () => (
  <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
    <IconButton icon="archive" label="Archive" kbd="E" size="sm" />
    <IconButton icon="copy" label="Copy link" size="sm" />
    <IconButton icon="trash" label="Delete" size="sm" />
    <IconButton icon="x" label="Close" kbd="Esc" size="sm" />
  </div>
);
