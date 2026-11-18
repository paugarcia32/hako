import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { parseTags } from "../lib/parse-tags.js";
import { projectsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { buttonClass, errorTextClass, inputClass, secondaryButtonClass } from "./styles.js";

type Props = { open: boolean; onClose(): void };

export function AddItemDialog({ open, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const projects = useQuery(projectsQuery);
  const save = useLibraryMutation(hako.items.save);
  const [url, setUrl] = useState("");
  const [projectId, setProjectId] = useState("");
  const [tags, setTags] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  function reset() {
    setUrl("");
    setProjectId("");
    setTags("");
    save.reset();
  }

  function close() {
    reset();
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const tagList = parseTags(tags);
    const { item, created } = await save.mutateAsync({
      url,
      ...(projectId && { projectId }),
      ...(tagList.length > 0 && { tags: tagList }),
    });
    close();
    if (!created) {
      await navigate({
        to: "/items/$itemId",
        params: { itemId: item.id },
        search: { existing: true },
      });
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={close}
      className="m-auto w-full max-w-md rounded-lg border border-stone-200 bg-white p-0 text-stone-800 shadow-xl backdrop:bg-black/30 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
    >
      <form onSubmit={(e) => void handleSubmit(e).catch(() => undefined)} className="space-y-4 p-5">
        <h2 className="font-semibold text-lg">Add a link</h2>
        <label className="block space-y-1">
          <span className="text-sm">URL</span>
          <input
            className={inputClass}
            type="url"
            required
            autoFocus
            placeholder="https://"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm">Project</span>
          <select
            className={inputClass}
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">No project</option>
            {projects.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-sm">Tags</span>
          <input
            className={inputClass}
            placeholder="comma, separated"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </label>
        {save.isError && (
          <p role="alert" className={errorTextClass}>
            {errorMessage(save.error)}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className={secondaryButtonClass} onClick={close}>
            Cancel
          </button>
          <button type="submit" className={buttonClass} disabled={save.isPending}>
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
