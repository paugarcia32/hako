import { type ItemStatus, itemStatuses } from "@hako/schemas";
import { SegmentedControl, type SegmentOption } from "@hako/ui";

type Props = { value: ItemStatus | undefined; onChange(status: ItemStatus | undefined): void };

const anyStatus = "any";

const options: SegmentOption[] = [
  { value: anyStatus, label: "All", icon: "layers" },
  { value: "inbox", label: "Inbox", icon: "inbox" },
  { value: "read", label: "Read", icon: "check" },
  { value: "archived", label: "Archived", icon: "archive" },
];

export function StatusFilter({ value, onChange }: Props) {
  return (
    <SegmentedControl
      label="Status"
      size="sm"
      options={options}
      value={value ?? anyStatus}
      onValueChange={(next) => onChange(itemStatuses.find((s) => s === next))}
    />
  );
}
