import { useEffect, useRef, useState } from "react";
import type { HoverBox } from "../models/hover-box.js";

// One highlight per container that follows the hovered or focused item; with `restSelector`
// it rests on that item (the active page) when the pointer leaves, otherwise it hides.
export function useHoverHighlight<T extends HTMLElement>(
  itemSelector: string,
  restSelector?: string,
  restKey?: unknown,
) {
  const containerRef = useRef<T>(null);
  const [box, setBox] = useState<HoverBox | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let target: Element | null = null;

    const place = (next: Element | null) => {
      target = next;
      if (!next) {
        setBox((previous) => previous && { ...previous, visible: false });
        return;
      }
      const outer = container.getBoundingClientRect();
      const inner = next.getBoundingClientRect();
      setBox((previous) => ({
        x: inner.left - outer.left + container.scrollLeft,
        y: inner.top - outer.top + container.scrollTop,
        width: inner.width,
        height: inner.height,
        visible: true,
        animate: Boolean(previous?.visible),
      }));
    };
    const itemAt = (node: EventTarget | null) => {
      const item = node instanceof Element ? node.closest(itemSelector) : null;
      return item && container.contains(item) ? item : null;
    };
    const rest = () => place(restSelector ? container.querySelector(restSelector) : null);

    const onPointerOver = (event: PointerEvent) => {
      const item = event.pointerType === "touch" ? null : itemAt(event.target);
      if (item && item !== target) place(item);
    };
    const onFocusIn = (event: FocusEvent) => {
      const item = itemAt(event.target);
      if (item) place(item);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!container.contains(event.relatedTarget instanceof Node ? event.relatedTarget : null)) {
        rest();
      }
    };
    const observer = new ResizeObserver(() => place(target));

    rest();
    observer.observe(container);
    container.addEventListener("pointerover", onPointerOver);
    container.addEventListener("pointerleave", rest);
    container.addEventListener("focusin", onFocusIn);
    container.addEventListener("focusout", onFocusOut);
    return () => {
      observer.disconnect();
      container.removeEventListener("pointerover", onPointerOver);
      container.removeEventListener("pointerleave", rest);
      container.removeEventListener("focusin", onFocusIn);
      container.removeEventListener("focusout", onFocusOut);
    };
  }, [itemSelector, restSelector, restKey]);

  return { containerRef, box };
}
