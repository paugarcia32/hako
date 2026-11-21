import type { MouseEvent } from "react";

// Modified clicks keep their default (new tab, new window) so the link's href still works.
export function onPlainClick(event: MouseEvent, run: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  event.preventDefault();
  run();
}
