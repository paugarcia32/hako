import { Command } from "cmdk";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { matchParts } from "../lib/match-parts.js";
import { useSelectionHighlight } from "../lib/use-selection-highlight.js";
import type { PaletteGroup } from "../models/palette-group.js";
import { overlayClassName } from "./dialog.js";
import { HoverHighlight } from "./hover-highlight.js";
import { Icon } from "./icon.js";
import { Kbd } from "./kbd.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  groups: PaletteGroup[];
  placeholder?: string;
  emptyText?: string;
  // Enter with no matching command hands the query over, e.g. to search all items.
  onSearch?(query: string): void;
};

export function CommandPalette({
  open,
  onOpenChange,
  groups,
  placeholder = "Type a command or search",
  emptyText = "No results",
  onSearch,
}: Props) {
  const [search, setSearch] = useState("");
  const searchRef = useRef(search);
  searchRef.current = search;
  const { containerRef, box } = useSelectionHighlight<HTMLDivElement>(
    "[cmdk-item][data-selected=true]",
    open,
  );
  const query = search.trim();

  useEffect(() => {
    if (!open) {
      setSearch("");
      return;
    }
    // Runs before Radix's own Escape handler (document, capture), so Esc clears the query first.
    const clearFirst = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || !searchRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      setSearch("");
    };
    window.addEventListener("keydown", clearFirst, { capture: true });
    return () => window.removeEventListener("keydown", clearFirst, { capture: true });
  }, [open]);

  function searchInstead(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || !onSearch || !query) return;
    if (document.querySelector("[cmdk-list] [cmdk-item]")) return;
    event.preventDefault();
    onOpenChange(false);
    onSearch(query);
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command palette"
      loop
      vimBindings={false}
      overlayClassName={overlayClassName}
      contentClassName="fixed top-1/5 left-1/2 z-50 w-full max-w-xl -translate-x-1/2 overflow-hidden rounded-lg border bg-surface shadow-dialog outline-none [--settle-from:calc(var(--space-1)*-1)] data-[state=closed]:animate-shrink-out data-[state=open]:animate-settle"
    >
      <div className="flex h-12 items-center gap-3 border-b px-4 text-tertiary">
        <Icon name="search" />
        <Command.Input
          value={search}
          onValueChange={setSearch}
          onKeyDown={searchInstead}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-base text-primary outline-none placeholder:text-tertiary focus-visible:outline-none"
        />
      </div>
      <Command.List
        ref={containerRef}
        className="relative h-(--cmdk-list-height) max-h-80 overflow-auto transition-[height] duration-base ease-out [&_[cmdk-list-sizer]]:p-2"
      >
        <HoverHighlight box={box} />
        <Command.Empty className="flex flex-col gap-1 p-6 text-center text-tertiary">
          {query ? (
            <>
              <span>No commands match “{query}”.</span>
              {onSearch && <span className="text-xs">Enter to search all items instead</span>}
            </>
          ) : (
            emptyText
          )}
        </Command.Empty>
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
                className="relative flex h-row-height cursor-pointer items-center gap-3 rounded-md px-2 text-primary text-sm"
              >
                {item.icon && <Icon name={item.icon} className="text-secondary" />}
                <span className="shrink-0">
                  {matchParts(item.label, query).map((part, index) => (
                    <span
                      key={index}
                      className={cx(
                        query && (part.match ? "font-semibold text-primary" : "text-secondary"),
                      )}
                    >
                      {part.text}
                    </span>
                  ))}
                </span>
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
