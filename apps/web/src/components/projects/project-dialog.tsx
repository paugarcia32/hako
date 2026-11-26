import {
  type ProjectColor,
  type ProjectIcon,
  pickProjectColor,
  projectColors,
  projectIcons,
} from "@hako/schemas";
import { Button, ColorPicker, Dialog, IconPicker, Input, ProjectBadge, Textarea } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { projectColorOptions } from "../../lib/project-appearance.js";
import { colorToken } from "../../lib/smart-view-color.js";
import type { ProjectDialogState } from "../../models/project-dialog-state.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = { state: ProjectDialogState | undefined; onClose(): void };

const maxDescription = 500;

export function ProjectDialog({ state, onClose }: Props) {
  const navigate = useNavigate();
  const projects = useQuery(projectsQuery);
  const editing = state?.mode === "edit" ? state.project : undefined;
  const focusDescription = state?.mode === "edit" && state.focus === "description";
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<ProjectColor>("neutral");
  const [icon, setIcon] = useState<ProjectIcon>("dot");
  const [error, setError] = useState<string>();
  const create = useLibraryMutation(hako.projects.create, {});
  const update = useLibraryMutation(
    (
      input: {
        id: string;
        name: string;
        description: string;
        color: ProjectColor;
        icon: ProjectIcon;
      },
      mutation,
    ) => {
      const { id, ...changes } = input;
      return hako.projects.update(id, changes, mutation);
    },
    {},
  );

  // The color the server would pick, shown preselected so creating looks like the result.
  const suggested = pickProjectColor(projects.data?.map((p) => p.color) ?? []);

  useEffect(() => {
    if (!state) return;
    setError(undefined);
    if (state.mode === "edit") {
      setName(state.project.name);
      setDescription(state.project.description ?? "");
      setColor(state.project.color);
      setIcon(state.project.icon);
    } else {
      setName("");
      setDescription("");
      setColor(suggested);
      setIcon("dot");
    }
    // Only when the dialog opens: the suggested color must not change while typing.
  }, [state]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, name, description, color, icon });
        onClose();
        return;
      }
      const project = await create.mutateAsync({ name, description, color, icon });
      onClose();
      await navigate({ to: "/projects/$projectId", params: { projectId: project.id } });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const token = colorToken(color);

  return (
    <Dialog
      open={state !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={editing ? "Edit project" : "New project"}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Name"
          required
          autoFocus={!focusDescription}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Textarea
          label="Description"
          hint={`${description.length}/${maxDescription} · Helps you and agents pick the right project`}
          maxLength={maxDescription}
          rows={3}
          autoFocus={focusDescription}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-secondary text-xs-medium">Color</legend>
          <ColorPicker
            label="Color"
            options={projectColorOptions}
            value={color}
            onValueChange={(next) => setColor(projectColors.find((c) => c === next) ?? "neutral")}
          />
        </fieldset>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-secondary text-xs-medium">Icon</legend>
          <IconPicker
            label="Icon"
            icons={[...projectIcons]}
            value={icon}
            color={token}
            onValueChange={(next) => setIcon(projectIcons.find((i) => i === next) ?? "dot")}
          />
        </fieldset>
        <div className="flex items-center gap-2 rounded-md border px-3 py-2">
          <span className="text-tertiary text-xs">Preview</span>
          <ProjectBadge name={name.trim() || "Project"} color={token} icon={icon} />
        </div>
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={create.isPending || update.isPending}>
            {editing ? "Save" : "Create project"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
