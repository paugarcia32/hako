import { Tabs, TabsPanel } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ImportHistoryTab } from "../components/imports/import-history-tab.js";
import { NewImportTab } from "../components/imports/new-import-tab.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";
import { useImportIntake } from "../lib/app-context.js";
import { importHistory, waitingImport } from "../lib/import-history.js";
import { importsQuery } from "../queries/import-queries.js";
import { useImportFlow } from "../queries/use-import-flow.js";

export function ImportSettingsPage() {
  const search = useSearch({ from: "/settings/import" });
  const navigate = useNavigate();
  const intake = useImportIntake();
  const flow = useImportFlow();
  const imports = useQuery(importsQuery);
  const tab = search.tab ?? "new";
  const { pickFile } = flow;

  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !imports.data) return;
    resumed.current = true;
    const waiting = waitingImport(imports.data.imports);
    if (waiting && !intake.file && !flow.importId && !flow.file) flow.resume(waiting.id);
  }, [imports.data, intake.file, flow]);

  useEffect(() => {
    if (!intake.file) return;
    pickFile(intake.file);
    intake.clear();
  }, [intake, pickFile]);

  // On document, so it runs after the drop zone and before the shell's window listener, which
  // would otherwise take a .txt as a new item.
  useEffect(() => {
    const onDrop = (event: DragEvent) => {
      if (event.defaultPrevented) return;
      const [file] = [...(event.dataTransfer?.files ?? [])];
      if (!file) return;
      event.preventDefault();
      pickFile(file);
      if (tab !== "new") void navigate({ to: "/settings/import", search: {} });
    };
    document.addEventListener("drop", onDrop);
    return () => document.removeEventListener("drop", onDrop);
  }, [pickFile, tab, navigate]);

  function selectTab(next: string) {
    void navigate({
      to: "/settings/import",
      search: next === "history" ? { tab: "history" } : {},
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader
        title="Import"
        description="Bring in bookmarks from your browser or another service. Nothing is saved until you start the import, and a finished import can be undone."
      />
      <Tabs
        label="Import"
        value={tab}
        onValueChange={selectTab}
        tabs={[
          { value: "new", label: "New import" },
          {
            value: "history",
            label: "History",
            ...(imports.data && { count: importHistory(imports.data.imports).length }),
          },
        ]}
      >
        <TabsPanel value="new">
          <NewImportTab flow={flow} />
        </TabsPanel>
        <TabsPanel value="history">
          <ImportHistoryTab highlightId={search.import} />
        </TabsPanel>
      </Tabs>
    </div>
  );
}
