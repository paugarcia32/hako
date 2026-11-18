import { Button } from "@hako/ui";

export const Variants = () => (
  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
    <Button variant="primary" icon="plus" kbd="N">Add item</Button>
    <Button variant="secondary" icon="upload">Import</Button>
    <Button variant="ghost" icon="filter">Filters</Button>
    <Button variant="danger" icon="trash">Revoke key</Button>
    <Button variant="link">Undo</Button>
  </div>
);

export const Small = () => (
  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
    <Button variant="primary" size="sm" icon="plus">Subscribe</Button>
    <Button variant="secondary" size="sm" icon="refresh">Retry</Button>
    <Button variant="ghost" size="sm" iconRight="chevronDown">Newest first</Button>
  </div>
);

export const States = () => (
  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
    <Button variant="primary" loading>Importing…</Button>
    <Button variant="secondary" disabled>Download list</Button>
    <Button variant="primary" disabled>Subscribe</Button>
  </div>
);
