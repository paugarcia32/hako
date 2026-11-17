import { type ItemStatus, itemStatuses } from "@hako/schemas";
import { selectClass } from "./styles.js";

type Props = { value: ItemStatus | undefined; onChange(status: ItemStatus | undefined): void };

export function StatusFilter({ value, onChange }: Props) {
  return (
    <select
      aria-label="Status"
      className={selectClass}
      value={value ?? ""}
      onChange={(e) => onChange(itemStatuses.find((s) => s === e.target.value))}
    >
      <option value="">Any status</option>
      {itemStatuses.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
