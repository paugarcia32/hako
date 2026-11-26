import { cx } from "@hako/ui";
import { importSources } from "../../lib/import-sources.js";
import type { ImportSourceId } from "../../models/import-source.js";

type Props = { value: ImportSourceId; onChange(id: ImportSourceId): void };

export function ImportSourcePicker({ value, onChange }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="Source"
      className="grid grid-cols-1 gap-2 @md:grid-cols-2 @2xl:grid-cols-3"
    >
      {importSources.map((source) => {
        const selected = source.id === value;
        return (
          <label
            key={source.id}
            className={cx(
              "flex min-w-0 cursor-pointer gap-3 rounded-md border bg-surface p-3 transition-colors duration-fast ease-out has-focus-visible:ring-1 has-focus-visible:ring-focus-ring",
              selected ? "border-accent" : "hover:border-strong",
            )}
          >
            <input
              type="radio"
              name="import-source"
              value={source.id}
              checked={selected}
              onChange={() => onChange(source.id)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cx(
                "mt-0.5 size-4 shrink-0 rounded-full border bg-surface",
                selected ? "border-4 border-accent" : "border-control",
              )}
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-primary text-sm-medium">{source.label}</span>
              <span className="text-tertiary text-xs">{source.hint}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
