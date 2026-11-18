import { Kbd } from "@hako/ui";

export const Keys = () => (
  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
    <Kbd>⌘K</Kbd>
    <Kbd>/</Kbd>
    <Kbd>E</Kbd>
    <Kbd>Esc</Kbd>
  </div>
);

export const Inverse = () => (
  <div className="bg-inverse text-inverse" style={{ display: "inline-flex", gap: 8, padding: 8, borderRadius: 6 }}>
    <Kbd inverse>N</Kbd>
    <Kbd inverse>Esc</Kbd>
  </div>
);
