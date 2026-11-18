import { Tabs as TabsPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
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
  return (
    <TabsPrimitive.Root value={value} onValueChange={onValueChange} className={className}>
      <TabsPrimitive.List aria-label={label} className="flex gap-6 border-b">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            value={tab.value}
            className="relative inline-flex h-9 cursor-pointer items-center gap-1.5 text-sm-medium text-tertiary transition-colors duration-fast ease-out after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full hover:text-secondary data-[state=active]:text-primary data-[state=active]:after:bg-(--text-primary)"
          >
            {tab.label}
            {tab.count !== undefined && <span className="text-tertiary text-xs">{tab.count}</span>}
          </TabsPrimitive.Trigger>
        ))}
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
