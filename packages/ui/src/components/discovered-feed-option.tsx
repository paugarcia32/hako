import { cx } from "../lib/cx.js";

type Props = {
  // The radio group's name: options sharing it are exclusive.
  name: string;
  value: string;
  checked: boolean;
  onSelect(value: string): void;
  title: string;
  url: string;
  format: string;
  detail?: string;
};

export function DiscoveredFeedOption({
  name,
  value,
  checked,
  onSelect,
  title,
  url,
  format,
  detail,
}: Props) {
  return (
    <label
      className={cx(
        "flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-colors duration-fast ease-out hover:bg-hover has-focus-visible:ring-1 has-focus-visible:ring-focus-ring",
        checked && "border-focus-ring",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-accent outline-none"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-primary text-sm-medium">{title}</span>
        <span className="truncate font-mono text-mono-xs text-tertiary">
          {url} · {format}
        </span>
        {detail && <span className="text-tertiary text-xs">{detail}</span>}
      </span>
    </label>
  );
}
