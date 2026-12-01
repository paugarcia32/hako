import { IconButton, TagTableHeader, TagTableRow } from "@hako/ui";

const noop = () => {};

export const WithRows = () => (
  <div style={{ display: "flex", flexDirection: "column", maxWidth: 880 }}>
    <TagTableHeader />
    <ul style={{ listStyle: "none", margin: 0, padding: "4px 0 0", display: "flex", flexDirection: "column", gap: 1 }}>
      <TagTableRow
        name="rust"
        nameCell="rust"
        descriptionCell="Rust language, crates and tooling."
        countCell="87"
        lastUsedLabel="Today"
        selected={false}
        onSelectedChange={noop}
        actions={<IconButton icon="more" label="rust actions" size="sm" />}
      />
      <TagTableRow
        name="sqlite"
        nameCell="sqlite"
        descriptionCell="SQLite internals, pragmas and running it in production."
        countCell="34"
        lastUsedLabel="Yesterday"
        selected={false}
        onSelectedChange={noop}
        actions={<IconButton icon="more" label="sqlite actions" size="sm" />}
      />
    </ul>
  </div>
);
