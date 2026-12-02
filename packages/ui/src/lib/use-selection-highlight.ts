import { useEffect, useState } from "react";
import type { HoverBox } from "../models/hover-box.js";
import { measureBox } from "./measure-box.js";

// One highlight that follows whichever item matches `selector` (cmdk's data-selected), however it got selected.
export function useSelectionHighlight<T extends HTMLElement>(selector: string, enabled: boolean) {
  // A callback ref: portals (dialogs, the palette) mount their content a commit later.
  const [container, containerRef] = useState<T | null>(null);
  const [box, setBox] = useState<HoverBox | null>(null);

  useEffect(() => {
    if (!container || !enabled) {
      setBox(null);
      return;
    }
    const place = () => {
      const selected = container.querySelector(selector);
      setBox((previous) => {
        if (!selected) return previous?.visible ? { ...previous, visible: false } : previous;
        const next = measureBox(container, selected);
        const same =
          previous?.visible &&
          previous.x === next.x &&
          previous.y === next.y &&
          previous.width === next.width &&
          previous.height === next.height;
        return same ? previous : { ...next, visible: true, animate: Boolean(previous?.visible) };
      });
    };
    place();
    const mutations = new MutationObserver(place);
    mutations.observe(container, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-selected"],
    });
    const resizes = new ResizeObserver(place);
    resizes.observe(container);
    return () => {
      mutations.disconnect();
      resizes.disconnect();
    };
  }, [container, selector, enabled]);

  return { containerRef, box };
}
