import { TagChip, TagOriginIcon } from "@hako/ui";

export const NextToATag = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
    <span className="text-sm text-primary" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      k8s <TagOriginIcon agent="research-bot" />
    </span>
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <TagChip label="containers" />
      <TagOriginIcon agent="research-bot" />
    </span>
  </div>
);
