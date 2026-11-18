import { TagChip } from "@hako/ui";

const noop = () => {};

export const Variants = () => (
  <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
    <TagChip label="sqlite" />
    <TagChip label="backups" onRemove={noop} />
    <TagChip label="self-hosting" variant="suggested" onAccept={noop} onReject={noop} />
  </div>
);

export const Small = () => (
  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
    <TagChip size="sm" label="rust" />
    <TagChip size="sm" label="databases" />
    <TagChip size="sm" label="ai-agents" variant="suggested" />
  </div>
);
