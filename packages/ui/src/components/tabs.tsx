import { Tabs as TabsPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { useSlidingHighlight } from "../lib/use-sliding-highlight.js";
import type { TabOption } from "../models/tab-option.js";

type Props = {
  tabs: TabOption[];
  value: string;
  onValueChange(value: string): void;
  label: string;
  children: ReactNode;
  className?: string;
};

type PanelProps = { value: string; children: ReactNode; className?: string };

export function Tabs({ tabs, value, onValueChange, label, children, className }: Props) {
  const { listRef, box } = useSlidingHighlight<HTMLDivElement>("[data-state=active]", value);
  return (
    <TabsPrimitive.Root value={value} onValueChange={onValueChange} className={className}>
      <TabsPrimitive.List ref={listRef} aria-label={label} className="relative flex gap-6 border-b">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            value={tab.value}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 text-sm-medium text-tertiary transition-colors duration-fast ease-out hover:text-secondary data-[state=active]:text-primary"
          >
            {tab.label}
            {tab.count !== undefined && <span className="text-tertiary text-xs">{tab.count}</span>}
          </TabsPrimitive.Trigger>
        ))}
        {box && (
          <span
            aria-hidden
            className={cx(
              "pointer-events-none absolute -bottom-px left-0 h-0.5 rounded-full bg-(--text-primary)",
              box.animate && "transition-[transform,width] duration-base ease-out",
            )}
            style={{ width: box.width, transform: `translateX(${box.x}px)` }}
          />
        )}
      </TabsPrimitive.List>
      {children}
    </TabsPrimitive.Root>
  );
}

export function TabsPanel({ value, children, className }: PanelProps) {
  return (
    <TabsPrimitive.Content value={value} className={cx("pt-6 outline-none", className)}>
      {children}
    </TabsPrimitive.Content>
  );
}
