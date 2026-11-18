import {
  type ItemSummary,
  itemStatuses,
  type ProjectSummary,
  type UpdateItemInput,
} from "@hako/schemas";
import { useState } from "react";
import { parseTags } from "../lib/parse-tags.js";
import { inputClass, segmentClass, selectClass } from "./styles.js";

type Props = {
  item: ItemSummary;
  projects: ProjectSummary[];
  busy: boolean;
  onChange: (input: UpdateItemInput) => void;
};

const statusLabels = { inbox: "Inbox", read: "Read", archived: "Archived" } as const;

export function OrganizeControls({ item, projects, busy, onChange }: Props) {
  const [tags, setTags] = useState(item.tags.join(", "));

  function commitTags() {
    const next = parseTags(tags);
    if (next.join(",") !== item.tags.join(",")) onChange({ tags: next });
  }

  return (
    <div className="space-y-3">
      <label className="block space-y-1">
        <span className="text-stone-500 text-xs dark:text-stone-400">Project</span>
        <select
          className={selectClass}
          disabled={busy}
          value={item.project?.id ?? ""}
          onChange={(e) => onChange({ projectId: e.target.value || null })}
        >
          <option value="">No project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1">
        <span className="text-stone-500 text-xs dark:text-stone-400">Tags (comma-separated)</span>
        <input
          className={inputClass}
          disabled={busy}
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          onBlur={commitTags}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitTags();
          }}
        />
      </label>

      <fieldset className="flex gap-1">
        <legend className="sr-only">Status</legend>
        {itemStatuses.map((status) => (
          <button
            key={status}
            type="button"
            disabled={busy}
            aria-pressed={item.status === status}
            className={segmentClass}
            onClick={() => onChange({ status })}
          >
            {statusLabels[status]}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
