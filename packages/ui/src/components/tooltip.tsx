import { Tooltip as TooltipPrimitive } from "radix-ui";
import type { ReactElement, ReactNode } from "react";
import { Kbd } from "./kbd.js";

type Props = {
  label: ReactNode;
  kbd?: string;
  side?: "top" | "bottom" | "left" | "right";
  children: ReactElement;
};

export function Tooltip({ label, kbd, side = "top", children }: Props) {
  return (
    <TooltipPrimitive.Provider delayDuration={400}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={6}
            className="z-60 inline-flex items-center gap-2 rounded-sm bg-inverse px-2 py-1 text-inverse text-xs shadow-float"
          >
            {label}
            {kbd && <Kbd inverse>{kbd}</Kbd>}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
