import { Icon, VisuallyHidden } from "@hako/ui";

export const IconWithHiddenLabel = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <span className="text-agent" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <Icon name="agent" />
      <VisuallyHidden>Added by research-bot</VisuallyHidden>
      <span className="text-xs text-tertiary">The label is read by screen readers but not drawn.</span>
    </span>
  </div>
);
