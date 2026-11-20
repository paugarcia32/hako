import { maxNoteLength, type Note } from "@hako/schemas";
import { IconButton, Menu, OriginMarker, Skeleton, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useCommand, useShortcut } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { formatDateTime } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import { itemNotesQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { MarkdownContent } from "./markdown-content.js";

type Props = { itemId: string };
type AgentNoteProps = { note: Note; onDelete(): void; onCopy(): void };

const lengthWarningAt = maxNoteLength * 0.9;

function AgentNote({ note, onDelete, onCopy }: AgentNoteProps) {
  return (
    <li className="flex flex-col gap-2 rounded-md border px-4 py-3">
      <div className="flex items-center gap-2">
        <OriginMarker origin="agent" label={`Note by ${note.authorName ?? "an agent"}`} />
        <span className="flex-1 text-tertiary text-xs">{formatDateTime(note.createdAt)}</span>
        <Menu
          align="end"
          trigger={<IconButton icon="more" label="Note actions" />}
          items={[
            { label: "Copy text", icon: "copy", onSelect: onCopy },
            { label: "Delete note", icon: "trash", danger: true, onSelect: onDelete },
          ]}
        />
      </div>
      <MarkdownContent markdown={note.bodyMd} />
    </li>
  );
}

export function ItemNotes({ itemId }: Props) {
  const toast = useToast();
  const notes = useQuery(itemNotesQuery(itemId));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const cancelled = useRef(false);
  const setMine = useLibraryMutation(
    (bodyMd: string, mutation) => hako.items.notes.setMine(itemId, bodyMd, mutation),
    {},
  );
  const remove = useLibraryMutation(
    (noteId: string, mutation) => hako.items.notes.delete(itemId, noteId, mutation),
    {},
  );
  const mine = notes.data?.mine?.bodyMd ?? "";
  const agents = notes.data?.agents ?? [];

  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });

  function startEditing() {
    if (!notes.data) return;
    cancelled.current = false;
    setDraft(mine);
    setEditing(true);
  }

  function finishEditing() {
    setEditing(false);
    if (cancelled.current || draft.trim() === mine) return;
    setMine.mutate(draft, { onError: showError });
  }

  function copy(note: Note) {
    navigator.clipboard.writeText(note.bodyMd).then(
      () => toast.show({ message: "Copied the note" }),
      () => toast.show({ message: "Couldn't copy the note", tone: "danger" }),
    );
  }

  useShortcut("n", "Edit note", startEditing);
  useCommand({
    id: "item-edit-note",
    group: "Item",
    label: "Edit note",
    icon: "note",
    run: startEditing,
  });

  return (
    <section aria-label="Notes" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-tertiary text-xs-medium">Your note</h2>
        {!editing && mine && <IconButton icon="note" label="Edit note" onClick={startEditing} />}
      </div>
      {notes.isPending ? (
        <Skeleton variant="text" lines={2} />
      ) : editing ? (
        <div className="flex flex-col gap-1">
          <textarea
            aria-label="Your note"
            placeholder="Add a note…"
            // biome-ignore lint/a11y/noAutofocus: the user just asked to edit the note.
            autoFocus
            value={draft}
            maxLength={maxNoteLength}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={finishEditing}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                cancelled.current = true;
                e.currentTarget.blur();
              }
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.blur();
            }}
            className="-mx-2 field-sizing-content min-h-18 resize-none rounded-md bg-surface px-2 py-1 text-secondary text-sm outline-none ring-1 ring-focus-ring placeholder:text-tertiary"
          />
          <p className="text-tertiary text-xs">
            Markdown. Saves when you leave the field (Ctrl/Cmd+Enter); Esc cancels.
            {draft.length > lengthWarningAt &&
              ` ${draft.length.toLocaleString()} / ${maxNoteLength.toLocaleString()} characters.`}
          </p>
        </div>
      ) : mine ? (
        <MarkdownContent markdown={mine} />
      ) : (
        <button
          type="button"
          onClick={startEditing}
          className="-mx-2 rounded-md px-2 py-0.5 text-left text-sm text-tertiary transition-colors duration-fast ease-out hover:bg-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring"
        >
          Add a note…
        </button>
      )}

      {agents.length > 0 && (
        <>
          <h2 className="mt-2 text-tertiary text-xs-medium">Agent notes</h2>
          <ul className="flex flex-col gap-2">
            {agents.map((note) => (
              <AgentNote
                key={note.id}
                note={note}
                onCopy={() => copy(note)}
                onDelete={() => remove.mutate(note.id, { onError: showError })}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
