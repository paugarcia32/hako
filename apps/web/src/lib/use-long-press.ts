import { type MouseEvent, type PointerEvent, useEffect, useMemo, useRef } from "react";
import { createLongPress } from "./long-press.js";

const delayMs = 500;
const tolerancePx = 10;

export function useLongPress(onLongPress: (() => void) | undefined) {
  const latest = useRef(onLongPress);
  latest.current = onLongPress;
  const gesture = useMemo(
    () => createLongPress({ delayMs, tolerancePx, onLongPress: () => latest.current?.() }),
    [],
  );
  useEffect(() => gesture.cancel, [gesture]);

  if (!onLongPress) return {};
  return {
    onPointerDown: (event: PointerEvent) => {
      if (event.pointerType === "touch") gesture.start(event.clientX, event.clientY);
    },
    onPointerMove: (event: PointerEvent) => gesture.move(event.clientX, event.clientY),
    onPointerUp: gesture.cancel,
    onPointerCancel: gesture.cancel,
    onClickCapture: (event: MouseEvent) => {
      if (!gesture.takeFired()) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onContextMenu: (event: MouseEvent) => {
      if (event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === "touch") {
        event.preventDefault();
      }
    },
  };
}
