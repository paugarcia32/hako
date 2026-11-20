import type { ProjectDeleteMode, ProjectSummary } from "@hako/schemas";
import { Button, cx, Dialog, ProjectIcon } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { projectQuery, settingsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = { project: ProjectSummary | undefined; onClose(): void };
type OptionProps = {
  value: ProjectDeleteMode;
  checked: boolean;
  title: string;
  description: string;
  onSelect(value: ProjectDeleteMode): void;
};

function plural(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}

function Option({ value, checked, title, description, onSelect }: OptionProps) {
  return (
    <label
      className={cx(
        "flex cursor-pointer gap-3 rounded-md border px-3 py-2.5 transition-colors duration-fast ease-out hover:bg-hover",
        checked && "border-strong bg-hover",
      )}
    >
      <input
        type="radio"
        name="project-delete-mode"
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="mt-0.5 accent-accent"
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-primary text-sm-medium">{title}</span>
        <span className="text-secondary text-sm">{description}</span>
      </span>
    </label>
  );
}

export function DeleteProjectDialog({ project, onClose }: Props) {
  const navigate = useNavigate();
  const params = useParams({ strict: false });
  const detail = useQuery({ ...projectQuery(project?.id ?? ""), enabled: project !== undefined });
  const settings = useQuery(settingsQuery);
  const [mode, setMode] = useState<ProjectDeleteMode>("keep");
  const [error, setError] = useState<string>();
  const remove = useLibraryMutation(
    ({ id, items }: { id: string; items: ProjectDeleteMode }, mutation) =>
      hako.projects.delete(id, items, mutation),
    { openTrash: true },
  );

  useEffect(() => {
    if (project) {
      setMode("keep");
      setError(undefined);
    }
  }, [project]);

  const counts = detail.data?.counts;
  const total = counts ? counts.inbox + counts.read + counts.archived : (project?.itemCount ?? 0);
  const retention = settings.data?.trashRetentionDays;
  const restoreFor =
    typeof retention === "number" ? ` You can restore them for ${retention} days.` : "";
  const split = counts
    ? [
        counts.inbox > 0 && `${counts.inbox} in Inbox`,
        counts.read > 0 && `${counts.read} read`,
        counts.archived > 0 && `${counts.archived} archived`,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  async function confirm() {
    if (!project) return;
    setError(undefined);
    try {
      await remove.mutateAsync({ id: project.id, items: total === 0 ? "keep" : mode });
      onClose();
      if (params.projectId === project.id) await navigate({ to: "/" });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Dialog
      open={project !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`Delete project “${project?.name ?? ""}”`}
      description={
        total === 0
          ? "It has no items. It goes to the trash, where you can restore it."
          : `${plural(total, "item")}${split ? ` (${split})` : ""}.`
      }
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" loading={remove.isPending} onClick={() => void confirm()}>
            {total > 0 && mode === "delete"
              ? `Delete project and ${plural(total, "item")}`
              : "Delete project"}
          </Button>
        </>
      }
    >
      {project && total > 0 && (
        <div
          className="flex flex-col gap-2"
          role="radiogroup"
          aria-label="What happens to its items"
        >
          <div className="flex items-center gap-2 text-secondary text-xs">
            <ProjectIcon icon={project.icon} color={colorToken(project.color)} />
            {project.name}
          </div>
          <Option
            value="keep"
            checked={mode === "keep"}
            title="Keep the items"
            description={`Its ${plural(total, "item")} stay in Hako without a project.`}
            onSelect={setMode}
          />
          <Option
            value="delete"
            checked={mode === "delete"}
            title="Delete the items too"
            description={`The project and its ${plural(total, "item")} go to the trash.${restoreFor}`}
            onSelect={setMode}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </Dialog>
  );
}
