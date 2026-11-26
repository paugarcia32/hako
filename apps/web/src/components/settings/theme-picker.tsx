import { cx, Icon } from "@hako/ui";
import { themeOptions } from "../../lib/theme-options.js";
import type { ThemeChoice } from "../../models/theme-choice.js";

type Props = { value: ThemeChoice; onChange(choice: ThemeChoice): void };

function MiniWindow() {
  return (
    <div className="flex h-full w-full bg-app">
      <div className="flex w-6 shrink-0 flex-col gap-1 border-r bg-surface p-1.5">
        <span className="h-1 rounded-full bg-accent" />
        <span className="h-1 rounded-full bg-hover" />
        <span className="h-1 rounded-full bg-hover" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2">
        <span className="h-1.5 w-3/4 rounded-full bg-raised" />
        <span className="h-1.5 w-full rounded-full bg-hover" />
        <span className="h-1.5 w-2/3 rounded-full bg-hover" />
        <span className="size-2 rounded-full bg-accent" />
      </div>
    </div>
  );
}

function Preview({ choice }: { choice: ThemeChoice }) {
  if (choice === "system") {
    return (
      <div className="flex h-full w-full">
        <div data-theme="light" className="h-full w-1/2 overflow-hidden">
          <div className="h-full w-[200%]">
            <MiniWindow />
          </div>
        </div>
        <div data-theme="dark" className="h-full w-1/2 overflow-hidden">
          <div className="h-full w-[200%] -translate-x-1/2">
            <MiniWindow />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div data-theme={choice} className="h-full w-full">
      <MiniWindow />
    </div>
  );
}

export function ThemePicker({ value, onChange }: Props) {
  return (
    <div role="radiogroup" aria-label="Theme" className="flex flex-wrap gap-4">
      {themeOptions.map((option) => {
        const selected = option.choice === value;
        return (
          <label
            key={option.choice}
            className={cx(
              "flex w-40 cursor-pointer flex-col gap-2 rounded-lg border p-2 transition-colors duration-fast ease-out has-focus-visible:ring-1 has-focus-visible:ring-focus-ring",
              selected ? "border-focus-ring" : "hover:bg-hover",
            )}
          >
            <input
              type="radio"
              name="theme"
              value={option.choice}
              checked={selected}
              onChange={() => onChange(option.choice)}
              className="sr-only"
            />
            <div className="h-25 overflow-hidden rounded-md border">
              <Preview choice={option.choice} />
            </div>
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <p className="text-primary text-sm-medium">{option.label}</p>
                {option.hint && <p className="text-tertiary text-xs">{option.hint}</p>}
              </div>
              {selected && <Icon name="check" size="button" className="shrink-0 text-accent" />}
            </div>
          </label>
        );
      })}
    </div>
  );
}
