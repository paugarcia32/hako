import { maxNoteLength, type Note } from "@hako/schemas";
import { Icon, IconButton, Skeleton, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useCommand, useShortcut } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { formatDateTime } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import { itemNotesQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { MarkdownContent } from "./markdown-content.js";

type Props = { itemId: string; onSeek?(seconds: number): void };
type AgentNoteProps = {
  note: Note;
  onDelete(): void;
  onCopy(): void;
  onSeek?(seconds: number): void;
};

const lengthWarningAt = maxNoteLength * 0.9;
const ghostButtonClass =
  "inline-flex h-control-sm cursor-pointer items-center gap-1 rounded-sm px-2 text-tertiary text-xs transition-colors duration-fast ease-out hover:bg-hover hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring";

function AgentNote({ note, onDelete, onCopy, onSeek }: AgentNoteProps) {
  return (
    <li className="flex flex-col gap-1 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-agent text-xs-medium">
          <Icon name="agent" size="nav" />
          {note.authorName ?? "An agent"}
        </span>
        <span className="flex items-center gap-1">
          <IconButton icon="copy" size="sm" label="Copy note" onClick={onCopy} />
          <button type="button" className={ghostButtonClass} onClick={onDelete}>
            Remove
          </button>
        </span>
      </div>
      <MarkdownContent markdown={note.bodyMd} compact {...(onSeek && { onSeek })} />
      <span className="text-tertiary text-xs">Agent note · {formatDateTime(note.createdAt)}</span>
    </li>
  );
}

export function ItemNotes({ itemId, onSeek }: Props) {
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
  const mine = notes.data?.mine;
  const agents = notes.data?.agents ?? [];

  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });

  function startEditing() {
    if (!notes.data) return;
    cancelled.current = false;
    setDraft(mine?.bodyMd ?? "");
    setEditing(true);
  }

  function finishEditing() {
    setEditing(false);
    if (cancelled.current || draft.trim() === (mine?.bodyMd ?? "")) return;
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

  const empty = !editing && !mine && agents.length === 0;

  return (
    <section aria-label="Notes" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-tertiary text-xs-medium">Notes</h2>
        {!editing && (
          <button type="button" className={ghostButtonClass} onClick={startEditing}>
            <Icon name={mine ? "note" : "plus"} size="nav" />
            {mine ? "Edit note" : "Add note"}
          </button>
        )}
      </div>
      {notes.isPending ? (
        <Skeleton variant="text" lines={2} />
      ) : (
        <>
          {editing && (
            <div className="flex flex-col gap-1 rounded-lg border p-3 focus-within:border-focus-ring">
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
                className="field-sizing-content min-h-18 resize-none bg-transparent text-primary text-sm outline-none placeholder:text-tertiary"
              />
              <p className="text-tertiary text-xs">
                Markdown. Saves when you leave the field (Ctrl/Cmd+Enter); Esc cancels.
                {draft.length > lengthWarningAt &&
                  ` ${draft.length.toLocaleString()} / ${maxNoteLength.toLocaleString()} characters.`}
              </p>
            </div>
          )}
          {!editing && mine && (
            <div className="flex flex-col gap-1 rounded-lg border p-3">
              <MarkdownContent markdown={mine.bodyMd} compact {...(onSeek && { onSeek })} />
              <span className="text-tertiary text-xs">You · {formatDateTime(mine.updatedAt)}</span>
            </div>
          )}
          {agents.length > 0 && (
            <ul className="flex flex-col gap-2">
              {agents.map((note) => (
                <AgentNote
                  key={note.id}
                  note={note}
                  onCopy={() => copy(note)}
                  onDelete={() => remove.mutate(note.id, { onError: showError })}
                  {...(onSeek && { onSeek })}
                />
              ))}
            </ul>
          )}
          {empty && <p className="text-sm text-tertiary">No notes yet.</p>}
        </>
      )}
    </section>
  );
}
