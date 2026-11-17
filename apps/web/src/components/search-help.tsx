import { useEffect, useRef, useState } from "react";
import type { SyntaxRow } from "../models/syntax-row.js";

const rows: SyntaxRow[] = [
  { syntax: 'word  "exact phrase"', meaning: "Free text" },
  { syntax: "tag:rust  -tag:rust", meaning: "Has / doesn't have the tag" },
  { syntax: 'project:"side projects"', meaning: "In the project (any case)" },
  { syntax: "-project:work  no:project", meaning: "Not in the project / in none" },
  { syntax: "status:inbox  -status:archived", meaning: "Status" },
  { syntax: "type:article  type:link", meaning: "Type" },
  { syntax: "is:untagged  is:failed", meaning: "No tags / fetch failed" },
];

export function SearchHelp() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        aria-label="Search syntax"
        aria-expanded={open}
        className="flex size-7 items-center justify-center rounded-md text-sm text-stone-500 hover:bg-stone-200 dark:text-stone-400 dark:hover:bg-stone-800"
        onClick={() => setOpen((v) => !v)}
      >
        ?
      </button>
      {open && (
        <div className="absolute right-0 z-10 mt-2 w-96 max-w-[calc(100vw-2rem)] rounded-md border border-stone-200 bg-white p-3 text-xs shadow-lg dark:border-stone-700 dark:bg-stone-900">
          <table className="w-full">
            <tbody>
              {rows.map((row) => (
                <tr key={row.syntax}>
                  <td className="whitespace-nowrap py-1 pr-3 font-mono">{row.syntax}</td>
                  <td className="py-1 text-stone-500 dark:text-stone-400">{row.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            Filters combine with AND. Press / to search from anywhere.
          </p>
        </div>
      )}
    </div>
  );
}
