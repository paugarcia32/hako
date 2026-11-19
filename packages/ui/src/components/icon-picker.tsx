import { ToggleGroup } from "radix-ui";
import { useState } from "react";
import { cx } from "../lib/cx.js";
import type { ProjectIconName } from "../models/project-icon-name.js";
import { Input } from "./input.js";
import { ProjectIcon } from "./project-icon.js";

type Props = {
  icons: ProjectIconName[];
  value: ProjectIconName;
  onValueChange(value: ProjectIconName): void;
  label: string;
  // Color token used to tint the icons, as they will look.
  color?: string | undefined;
  className?: string;
};

export function IconPicker({ icons, value, onValueChange, label, color, className }: Props) {
  const [search, setSearch] = useState("");
  const shown = icons.filter((icon) => icon.includes(search.trim().toLowerCase()));
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <Input
        type="search"
        icon="search"
        aria-label={`Search ${label.toLowerCase()}`}
        placeholder="Search icons"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <ToggleGroup.Root
        type="single"
        value={value}
        onValueChange={(next) => {
          const icon = icons.find((i) => i === next);
          if (icon) onValueChange(icon);
        }}
        aria-label={label}
        className="flex flex-wrap gap-1"
      >
        {shown.map((icon) => (
          <ToggleGroup.Item
            key={icon}
            value={icon}
            aria-label={icon}
            title={icon}
            className="grid size-7 cursor-pointer place-items-center rounded-md border border-transparent transition-colors duration-fast ease-out hover:bg-hover data-[state=on]:border-strong data-[state=on]:bg-hover"
          >
            <ProjectIcon icon={icon} color={color} size="button" />
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      {shown.length === 0 && <p className="text-tertiary text-xs">No icon matches</p>}
    </div>
  );
}
