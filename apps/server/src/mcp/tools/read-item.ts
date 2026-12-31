import { type ItemReading, readWindow } from "@hako/core/items";
import type { ItemNotes } from "@hako/core/notes";
import { ReadItemToolInput } from "@hako/schemas";
import { defineTool } from "../define-tool.js";
import { describeItem } from "../describe-item.js";
import { oneLine, savedContent } from "../saved-content.js";

const maxInlineNotesLength = 4000;
const maxOutlineEntries = 200;

export const readItem = defineTool({
  name: "read_item",
  level: "read",
  title: "Read an item",
  description: `Read a saved item: its details, its notes and its text (article, video transcript, PDF or text file).
A long text answers with a numbered outline: that is a successful answer, not an error. Call again with \`from\` and \`to\` to read those sections, or those pages of a PDF.
When an answer is cut, it says which \`offset\` to go on with. \`part: "notes"\` reads only the notes.`,
  input: ReadItemToolInput,
  annotations: { readOnlyHint: true, openWorldHint: false },
  run({ services }, { id, part, ...range }) {
    if (part === "notes") {
      services.items.get(id);
      return readNotes(id, notesText(services.notes.list(id)), range.offset);
    }
    const found = services.items.read(id, range);
    const text = readingText(found);
    if (Object.keys(range).length > 0) return text;
    const notes = notesText(services.notes.list(id));
    return `${savedContent(describeItem(found.item))}\n\n${notesSummary(notes)}\n\n${text}`;
  },
});

function notesText({ mine, agents }: ItemNotes): string {
  return [
    ...(mine ? [`[The user's note]\n${mine.bodyMd}`] : []),
    ...agents.map(
      (note) => `[Note by the agent ${oneLine(note.authorName ?? "")}]\n${note.bodyMd}`,
    ),
  ].join("\n\n");
}

function notesSummary(notes: string): string {
  if (!notes) return "It has no notes.";
  if (notes.length <= maxInlineNotesLength) return `Notes:\n${savedContent(notes)}`;
  return `It has ${notes.length} characters of notes: call read_item with part "notes" to read them.`;
}

function readNotes(id: string, notes: string, offset?: number): string {
  if (!notes) return "It has no notes.";
  const { text, nextOffset } = readWindow(notes, offset);
  if (nextOffset === undefined) return savedContent(text);
  return `${savedContent(text)}\nCut here. To go on: read_item ${JSON.stringify({ id, part: "notes", offset: nextOffset })}`;
}

function readingText({ item, unit, pending, reading }: ItemReading): string {
  const wait = pending ? "\nIts text is still being extracted: more may appear in a while." : "";
  if (reading.kind === "empty") {
    if (pending) return "It has no text yet: it is still being extracted. Try again in a while.";
    const reason = item.fetchError ? ` The last attempt failed: ${item.fetchError}.` : "";
    return `Hako has no text for this item.${reason}`;
  }
  if (reading.kind === "outline") {
    const entries = reading.entries.slice(0, maxOutlineEntries).map((entry) => {
      const start =
        entry.startSeconds === undefined ? "" : `, from ${Math.floor(entry.startSeconds)}s`;
      const indent = "  ".repeat((entry.level ?? 1) - 1);
      return `${indent}${entry.number}. ${oneLine(entry.title ?? "(no title)")} (${entry.length} characters${start})`;
    });
    const hidden = reading.count - entries.length;
    const rest = hidden > 0 ? `\nSections up to ${reading.count} exist but are not listed.` : "";
    return `The text is long (${reading.length} characters), so this is its outline:\n${savedContent(entries.join("\n"))}${rest}\nTo read some sections: read_item ${JSON.stringify({ id: item.id, from: 1, to: 2 })}${wait}`;
  }
  const { from, to, count, length, text, nextOffset } = reading;
  const heading = `Text, ${unit}s ${from} to ${to} of ${count}:`;
  const cut =
    nextOffset === undefined
      ? ""
      : `\nCut at character ${nextOffset} of ${length}. To go on: read_item ${JSON.stringify({ id: item.id, from, to, offset: nextOffset })}`;
  return `${heading}\n${savedContent(text)}${cut}${wait}`;
}
