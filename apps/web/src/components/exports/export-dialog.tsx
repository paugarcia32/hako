import { type ExportFormat, exportFormats } from "@hako/schemas";
import { Button, Dialog, SegmentedControl, Select, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { buildExportScope } from "../../lib/export-request.js";
import { exportFormatHints, exportFormatLabel } from "../../lib/export-text.js";
import type { ExportScopeKind } from "../../models/export-scope-kind.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { useExportActions } from "../../queries/use-export-actions.js";

type Props = {
  open: boolean;
  onClose(): void;
  // Set when opened from a view or a search: enables the "This view" scope.
  query?: string | undefined;
};

const formatOptions = exportFormats.map((format) => ({
  value: format,
  label: exportFormatLabel(format),
}));

export function ExportDialog({ open, onClose, query }: Props) {
  const toast = useToast();
  const navigate = useNavigate();
  const { create } = useExportActions();
  const projects = useQuery(projectsQuery);
  const [format, setFormat] = useState<ExportFormat>("html");
  const [scopeKind, setScopeKind] = useState<ExportScopeKind>("library");
  const [pickedProject, setPickedProject] = useState<string>();

  const projectOptions = projects.data?.map((p) => ({ value: p.id, label: p.name })) ?? [];
  const projectId = pickedProject ?? projectOptions[0]?.value;
  const effectiveKind = scopeKind === "view" && !query ? "library" : scopeKind;
  const scope = buildExportScope(effectiveKind, projectId, query);
  const scopeOptions = [
    { value: "library", label: "Whole library" },
    { value: "project", label: "One project" },
    ...(query ? [{ value: "view", label: "This view" }] : []),
  ];

  function close() {
    create.reset();
    onClose();
  }

  function start() {
    if (!scope) return;
    create.mutate(
      { format, scope },
      {
        onSuccess: () => {
          close();
          toast.show({
            message: "Exporting in the background",
            tone: "success",
            action: {
              label: "View",
              onClick: () => void navigate({ to: "/settings", hash: "data" }),
            },
          });
        },
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      title="Export"
      description="Hako prepares the file in the background. The trash is never included."
      actions={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!scope} loading={create.isPending} onClick={start}>
            Export
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-secondary text-sm-medium">Format</span>
        <SegmentedControl
          label="Format"
          size="sm"
          options={formatOptions}
          value={format}
          onValueChange={(value) => {
            const next = exportFormats.find((candidate) => candidate === value);
            if (next) setFormat(next);
          }}
        />
        <p className="text-tertiary text-xs">{exportFormatHints[format]}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-secondary text-sm-medium">What to export</span>
        <SegmentedControl
          label="What to export"
          size="sm"
          options={scopeOptions}
          value={effectiveKind}
          onValueChange={(value) => {
            if (value === "library" || value === "project" || value === "view") {
              setScopeKind(value);
            }
          }}
        />
        {effectiveKind === "view" && <p className="text-tertiary text-xs">{query}</p>}
      </div>

      {effectiveKind === "project" &&
        (projectOptions.length > 0 ? (
          <Select
            label="Project"
            value={projectId ?? ""}
            options={projectOptions}
            onValueChange={setPickedProject}
          />
        ) : (
          <p className="text-tertiary text-sm">There are no projects yet.</p>
        ))}

      {create.isError && (
        <p role="alert" className="text-danger text-sm">
          {errorMessage(create.error)}
        </p>
      )}
    </Dialog>
  );
}
