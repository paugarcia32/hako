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
      <mark key={start} className="rounded-sm bg-accent-soft px-0.5 text-primary">
        {snippet.text.slice(start, start + length)}
      </mark>,
    );
    at = start + length;
  }
  if (at < snippet.text.length) parts.push(snippet.text.slice(at));

  const source = snippet.note
    ? snippet.note.author === "user"
      ? "In your note"
      : `In a note by ${snippet.note.authorName ?? "an agent"}`
    : [snippet.page !== undefined && `p. ${snippet.page}`, snippet.headingPath]
        .filter(Boolean)
        .join(" · ") || undefined;

  return (
    <p className="line-clamp-2 text-secondary text-xs">
      {source && <span className="mr-1 text-tertiary text-xs-medium">{source} ·</span>}
      {parts}
    </p>
  );
}
