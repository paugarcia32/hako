import { SmartViewLayout } from "@hako/schemas";
import { SegmentedControl } from "@hako/ui";
import { useShortcut } from "../../lib/app-context.js";

type Props = {
  value: SmartViewLayout;
  onChange: (layout: SmartViewLayout) => void;
};

const layoutOptions = [
  { value: "list", icon: "list", label: "List" },
  { value: "board", icon: "board", label: "Board" },
] as const;

export function LayoutSwitcher({ value, onChange }: Props) {
  useShortcut("v", "Switch list or board", () => onChange(value === "list" ? "board" : "list"));

  return (
    <SegmentedControl
      label="View"
      options={[...layoutOptions]}
      value={value}
      onValueChange={(next) => {
        const layout = SmartViewLayout.safeParse(next);
        if (layout.success) onChange(layout.data);
      }}
    />
  );
}
