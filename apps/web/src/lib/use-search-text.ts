import { useEffect, useRef, useState } from "react";

const debounceMs = 250;

export function useSearchText(q: string, commit: (q: string) => void) {
  const [text, setText] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latestCommit = useRef(commit);
  latestCommit.current = commit;

  if (q !== syncedQ) {
    setSyncedQ(q);
    if (q !== text.trim()) setText(q);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function change(value: string) {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => latestCommit.current(value.trim()), debounceMs);
  }

  function setNow(value: string) {
    clearTimeout(timer.current);
    setText(value);
    latestCommit.current(value.trim());
  }

  return { text, change, setNow };
}
