import type { ImportFolder, ImportOptions } from "@hako/schemas";
import { Button, Dialog, Icon } from "@hako/ui";
import { useState } from "react";
import { countImportFolders, importFolderMappings } from "../../lib/import-folder-mapping.js";
import { plural } from "../../lib/import-text.js";
import type { ImportFolderTarget } from "../../models/import-folder-mapping.js";
import { ImportFolderTree } from "./import-folder-tree.js";

type Props = { folders: ImportFolder[]; mode: ImportOptions["folders"] };
type ChipProps = { target: ImportFolderTarget };

const previewLimit = 4;

function TargetChip({ target }: ChipProps) {
  return (
    <span className="inline-flex h-5 items-center gap-1 rounded-sm border border-strong px-2 text-secondary text-xs">
      {target.kind === "project" && <Icon name="folder" size="nav" />}
      {target.name}
      {target.existingProject && <span className="text-tertiary">· existing project</span>}
    </span>
  );
}

export function ImportFolderPreview({ folders, mode }: Props) {
  const [reviewing, setReviewing] = useState(false);
  if (mode === "ignore") return null;
  const mappings = importFolderMappings(folders, mode, previewLimit);
  const total = countImportFolders(folders);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2">
      {mappings.map((mapping) => (
        <span key={mapping.from} className="inline-flex items-center gap-1 text-tertiary text-xs">
          {mapping.from}
          <Icon name="chevronRight" size="nav" />
          {mapping.targets.length === 0 ? (
            <span>no tag</span>
          ) : (
            <span className="inline-flex flex-wrap items-center gap-1">
              {mapping.targets.map((target) => (
                <TargetChip key={`${target.kind}:${target.name}`} target={target} />
              ))}
            </span>
          )}
        </span>
      ))}
      <Button variant="link" size="sm" onClick={() => setReviewing(true)}>
        {`Review all ${total}`}
      </Button>
      <Dialog
        open={reviewing}
        onOpenChange={setReviewing}
        title="Folders in the file"
        description={`${plural(total, "folder", "folders")}, with the number of links in each.`}
        className="max-w-lg"
      >
        <ImportFolderTree folders={folders} className="max-h-96" />
      </Dialog>
    </div>
  );
}
