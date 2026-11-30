import { Command } from "cmdk";
import type { PaletteGroup } from "../models/palette-group.js";
import { overlayClassName } from "./dialog.js";
import { Icon } from "./icon.js";
import { Kbd } from "./kbd.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  groups: PaletteGroup[];
  placeholder?: string;
  emptyText?: string;
};

export function CommandPalette({
  open,
  onOpenChange,
  groups,
  placeholder = "Type a command or search",
  emptyText = "No results",
}: Props) {
  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command palette"
      loop
      vimBindings={false}
      overlayClassName={overlayClassName}
      contentClassName="fixed top-1/5 left-1/2 z-50 w-full max-w-xl -translate-x-1/2 animate-rise overflow-hidden rounded-lg border bg-surface shadow-dialog outline-none"
    >
      <div className="flex h-12 items-center gap-3 border-b px-4 text-tertiary">
        <Icon name="search" />
        <Command.Input
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-base text-primary outline-none placeholder:text-tertiary focus-visible:outline-none"
        />
      </div>
      <Command.List className="max-h-80 overflow-auto p-2">
        <Command.Empty className="p-6 text-center text-tertiary">{emptyText}</Command.Empty>
        {groups.map((group) => (
          <Command.Group
            key={group.label}
            heading={group.label}
            className="[&+&]:mt-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-tertiary [&_[cmdk-group-heading]]:text-xs-medium"
          >
            {group.items.map((item) => (
              <Command.Item
                key={item.id}
                value={`${group.label} ${item.label}`}
                keywords={item.keywords}
                onSelect={() => {
                  onOpenChange(false);
                  item.onSelect();
                }}
                className="flex h-row-height cursor-pointer items-center gap-3 rounded-md px-2 text-primary text-sm data-[selected=true]:bg-hover"
              >
                {item.icon && <Icon name={item.icon} className="text-secondary" />}
                <span className="shrink-0">{item.label}</span>
                <span className="min-w-0 flex-1 truncate text-tertiary text-xs">{item.hint}</span>
                {item.kbd && <Kbd>{item.kbd}</Kbd>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
      <div className="flex gap-4 border-t bg-app px-4 py-2 text-tertiary text-xs touch:hidden">
        <span className="inline-flex items-center gap-1.5">
          <Kbd>↑ ↓</Kbd> Move
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Kbd>↵</Kbd> Run
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Kbd>Esc</Kbd> Close
        </span>
      </div>
    </Command.Dialog>
  );
}
