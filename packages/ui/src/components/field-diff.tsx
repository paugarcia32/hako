import { cx } from "../lib/cx.js";

type Props = {
  field: string;
  from?: string;
  to?: string;
  emptyLabel?: string;
  className?: string;
};

type SideProps = { value: string | undefined; emptyLabel: string; tone: string };

function Side({ value, emptyLabel, tone }: SideProps) {
  return value ? (
    <span className={cx("min-w-0 whitespace-pre-wrap break-words text-sm", tone)}>{value}</span>
  ) : (
    <span className="text-faint text-sm italic">{emptyLabel}</span>
  );
}

export function FieldDiff({ field, from, to, emptyLabel = "empty", className }: Props) {
  return (
    <div className={cx("flex flex-col gap-1", className)}>
      <p className="text-tertiary text-xs">{field}</p>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <Side value={from} emptyLabel={emptyLabel} tone="text-secondary line-through" />
        <span aria-hidden="true" className="text-sm text-tertiary">
          →
        </span>
        <Side value={to} emptyLabel={emptyLabel} tone="text-primary" />
      </div>
    </div>
  );
}
