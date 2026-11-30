import type { LongPressOptions } from "../models/long-press-options.js";

export function createLongPress({ delayMs, tolerancePx, onLongPress }: LongPressOptions) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let origin = { x: 0, y: 0 };
  let fired = false;

  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }

  return {
    start(x: number, y: number) {
      cancel();
      fired = false;
      origin = { x, y };
      timer = setTimeout(() => {
        timer = undefined;
        fired = true;
        onLongPress();
      }, delayMs);
    },
    move(x: number, y: number) {
      if (Math.hypot(x - origin.x, y - origin.y) > tolerancePx) cancel();
    },
    cancel,
    // The tap that ends a long press must not also open the item.
    takeFired(): boolean {
      const was = fired;
      fired = false;
      return was;
    },
  };
}
