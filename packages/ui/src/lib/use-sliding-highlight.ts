import { useLayoutEffect, useRef, useState } from "react";
import type { HighlightBox } from "../models/highlight-box.js";

export function useSlidingHighlight<T extends HTMLElement>(selector: string, selected: string) {
  const listRef = useRef<T>(null);
  const [box, setBox] = useState<HighlightBox | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const target = list?.querySelector<HTMLElement>(selector);
    if (!list || !target) {
      setBox(null);
      return;
    }
    // The first placement must not slide in from 0.
    const measure = () =>
      setBox((previous) => ({
        x: target.offsetLeft,
        width: target.offsetWidth,
        animate: previous !== null,
      }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(target);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [selector, selected]);

  return { listRef, box };
}
