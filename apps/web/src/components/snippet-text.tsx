import type { SearchSnippet } from "@hako/schemas";
import type { ReactNode } from "react";

type Props = { snippet: SearchSnippet };

export function SnippetText({ snippet }: Props) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const { start, length } of snippet.matches) {
    if (start < at) continue;
    if (start > at) parts.push(snippet.text.slice(at, start));
    parts.push(
      <mark
        key={start}
        className="rounded-sm bg-amber-200 px-0.5 text-inherit dark:bg-amber-700/60"
      >
        {snippet.text.slice(start, start + length)}
      </mark>,
    );
    at = start + length;
  }
  if (at < snippet.text.length) parts.push(snippet.text.slice(at));

  return (
    <p className="text-stone-600 text-xs dark:text-stone-400">
      {snippet.headingPath && (
        <span className="mr-1 font-medium text-stone-500 dark:text-stone-300">
          {snippet.headingPath} ·
        </span>
      )}
      {parts}
    </p>
  );
}
