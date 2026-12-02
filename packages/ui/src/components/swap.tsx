import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";

type Props = {
  swapped: boolean;
  from: ReactNode;
  to: ReactNode;
  className?: string;
};

const layerClass = "swap-layer inline-flex items-center justify-center gap-[inherit]";

// Both layers share one grid cell, so the control keeps the width of the longer one.
export function Swap({ swapped, from, to, className }: Props) {
  return (
    <span className={cx("inline-grid gap-[inherit]", className)}>
      <span aria-hidden={swapped} className={cx(layerClass, swapped && "scale-80 opacity-0")}>
        {from}
      </span>
      <span aria-hidden={!swapped} className={cx(layerClass, !swapped && "scale-80 opacity-0")}>
        {to}
      </span>
    </span>
  );
}
