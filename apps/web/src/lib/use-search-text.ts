import { useEffect, useRef, useState } from "react";

const debounceMs = 250;

// Keeps the typed text local so typing never waits on the URL; `commit` gets the trimmed text
// after a pause, or at once for changes that are not typing.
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
