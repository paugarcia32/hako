import { Button, Dialog, Select } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useEffect, useState } from "react";
import { projectsQuery } from "../../queries/library-queries.js";

type Props = {
  open: boolean;
  title: string;
  description?: string;
  submitLabel: string;
  busy?: boolean;
  onClose(): void;
  onPick(projectId: string): void;
};

export function ProjectPickerDialog({
  open,
  title,
  description,
  submitLabel,
  busy,
  onClose,
  onPick,
}: Props) {
  const projects = useQuery(projectsQuery);
  const [projectId, setProjectId] = useState("");
  const first = projects.data?.[0]?.id;

  useEffect(() => {
    if (open && first) setProjectId((current) => current || first);
  }, [open, first]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (projectId) onPick(projectId);
  }

  const empty = projects.data?.length === 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={title}
      {...(description && { description })}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {empty ? (
          <p className="text-sm text-tertiary">Create a project first.</p>
        ) : (
          <Select
            label="Project"
            autoFocus
            value={projectId}
            onValueChange={(picked) => {
              setProjectId(picked);
              onPick(picked);
            }}
            options={projects.data?.map((p) => ({ value: p.id, label: p.name })) ?? []}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!projectId} loading={busy}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
