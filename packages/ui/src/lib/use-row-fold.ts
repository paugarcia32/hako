import { useLayoutEffect, useRef, useState } from "react";
import type { FoldState } from "../models/folding-entry.js";

// A row that enters mounts folded and opens on the next commit; pair `folded` with `fold-motion`.
export function useRowFold<T extends HTMLElement>(fold: FoldState | undefined) {
  const ref = useRef<T>(null);
  const [opened, setOpened] = useState(fold !== "entering");

  useLayoutEffect(() => {
    if (opened) return;
    // Reading the size commits the folded style, so opening transitions from it.
    ref.current?.getBoundingClientRect();
    setOpened(true);
  }, [opened]);

  return { ref, folded: fold === "leaving" || !opened, inert: fold === "leaving" };
}
