import { useCallback, useLayoutEffect, useRef } from "react";

type Positions = Map<string, { x: number; y: number }>;

function positionsIn(container: HTMLElement | null): Positions {
  const positions: Positions = new Map();
  for (const el of container?.querySelectorAll<HTMLElement>("[data-flip-id]") ?? []) {
    const parent = el.offsetParent?.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    positions.set(el.dataset.flipId ?? "", {
      x: rect.left - (parent?.left ?? 0),
      y: rect.top - (parent?.top ?? 0),
    });
  }
  return positions;
}

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// FLIP: when `layoutKey` changes, each `[data-flip-id]` child slides from where it was to its new slot.
// Call `snapshot()` right before a change to slide from the current spot (a row released mid-drag).
export function useFlip<T extends HTMLElement>(layoutKey: string, speed: "base" | "slow" = "base") {
  const containerRef = useRef<T>(null);
  const settled = useRef<Positions>(new Map());
  const snapshotted = useRef<Positions | null>(null);

  const snapshot = useCallback(() => {
    snapshotted.current = positionsIn(containerRef.current);
  }, []);

  useLayoutEffect(() => {
    const from = snapshotted.current ?? settled.current;
    snapshotted.current = null;
    const now = positionsIn(containerRef.current);
    const duration = Number.parseFloat(token(`--duration-${speed}`));
    for (const el of containerRef.current?.querySelectorAll<HTMLElement>("[data-flip-id]") ?? []) {
      const id = el.dataset.flipId ?? "";
      const before = from.get(id);
      const after = now.get(id);
      if (!before || !after || duration === 0) continue;
      const dx = before.x - after.x;
      const dy = before.y - after.y;
      if (dx === 0 && dy === 0) continue;
      el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], {
        duration,
        easing: token("--ease-out"),
      });
    }
    settled.current = now;
  }, [layoutKey, speed]);

  return { containerRef, snapshot };
}
