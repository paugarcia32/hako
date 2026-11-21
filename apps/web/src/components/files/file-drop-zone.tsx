import { cx, Icon } from "@hako/ui";
import { type DragEvent, useRef, useState } from "react";

type Props = {
  // The `accept` of the file picker, e.g. `image/*` or `.pdf,.md,.txt`.
  accept: string;
  // The matching check for drops and pastes: a file is taken only when this says so.
  accepts(file: File): boolean;
  chosen?: File;
  prompt: string;
  hint: string;
  onFile(file: File): void;
};

// The drop area shared by the image and file dialogs: click, drop or paste to choose a file.
export function FileDropZone({ accept, accepts, chosen, prompt, hint, onFile }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function pick(files: FileList | undefined | null) {
    const file = [...(files ?? [])].find(accepts);
    if (file) onFile(file);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files);
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={(event) => pick(event.target.files)}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cx(
          "flex flex-col items-center gap-2 rounded-lg border border-strong border-dashed px-4 py-8 text-secondary text-sm transition-colors duration-fast ease-out hover:bg-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring",
          dragging && "border-strong bg-hover",
        )}
      >
        <Icon name="upload" size="card" className="text-tertiary" />
        {chosen ? (
          <span className="max-w-full truncate text-primary">{chosen.name || "Pasted file"}</span>
        ) : (
          <span>{prompt}</span>
        )}
        <span className="text-tertiary text-xs">{hint}</span>
      </button>
    </>
  );
}
