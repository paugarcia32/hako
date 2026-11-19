import { Popover as PopoverPrimitive } from "radix-ui";
import type { ReactElement, ReactNode } from "react";
import { cx } from "../lib/cx.js";

type Props = {
  trigger: ReactElement;
  children: ReactNode;
  align?: "start" | "center" | "end";
  className?: string;
  open?: boolean;
  onOpenChange?(open: boolean): void;
};

export function Popover({
  trigger,
  children,
  align = "end",
  className,
  open,
  onOpenChange,
}: Props) {
  return (
    <PopoverPrimitive.Root
      {...(open !== undefined && { open })}
      {...(onOpenChange && { onOpenChange })}
    >
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align={align}
          sideOffset={6}
          collisionPadding={16}
          className={cx(
            "z-50 max-w-(--radix-popover-content-available-width) animate-rise rounded-md border bg-surface p-3 text-sm shadow-float outline-none",
            className,
          )}
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
