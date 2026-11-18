import { DropdownMenu } from "radix-ui";
import { type ReactElement, useRef } from "react";
import { cx } from "../lib/cx.js";
import type { MenuEntry } from "../models/menu-entry.js";
import { Icon } from "./icon.js";
import { Kbd } from "./kbd.js";

type Props = {
  trigger: ReactElement;
  items: MenuEntry[];
  align?: "start" | "center" | "end";
};

const itemClass =
  "flex h-7.5 cursor-pointer select-none items-center gap-2 rounded-sm px-2 text-primary text-sm outline-none data-disabled:cursor-not-allowed data-disabled:opacity-45 data-highlighted:bg-hover";

export const floatingPanelClassName =
  "z-50 flex min-w-50 flex-col rounded-md border bg-surface p-1 shadow-float";

export function Menu({ trigger, items, align = "start" }: Props) {
  const selected = useRef(false);
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={4}
          className={floatingPanelClassName}
          onCloseAutoFocus={(event) => {
            // An item may open a dialog; returning focus to the trigger would steal it.
            if (selected.current) event.preventDefault();
            selected.current = false;
          }}
        >
          {items.map((entry, index) => {
            const key = `${entry.type ?? "item"}-${index}`;
            if (entry.type === "separator") {
              return <DropdownMenu.Separator key={key} className="-mx-1 my-1 h-px bg-(--border)" />;
            }
            if (entry.type === "label") {
              return (
                <DropdownMenu.Label
                  key={key}
                  className="px-2 pt-1.5 pb-1 text-tertiary text-xs-medium"
                >
                  {entry.label}
                </DropdownMenu.Label>
              );
            }
            return (
              <DropdownMenu.Item
                key={key}
                disabled={entry.disabled}
                onSelect={() => {
                  selected.current = true;
                  entry.onSelect();
                }}
                className={cx(itemClass, entry.danger && "text-danger")}
              >
                {entry.icon && (
                  <Icon
                    name={entry.icon}
                    size="nav"
                    className={entry.danger ? "text-danger" : "text-secondary"}
                  />
                )}
                {entry.dot && (
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: `var(--${entry.dot})` }}
                  />
                )}
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                {entry.checked && <Icon name="check" size="nav" className="text-accent" />}
                {entry.kbd && <Kbd>{entry.kbd}</Kbd>}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
