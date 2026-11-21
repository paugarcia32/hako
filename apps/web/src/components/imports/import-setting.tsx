import { Button, SettingsRow } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useOverlays } from "../../lib/app-context.js";
import { formatDateTime } from "../../lib/format.js";
import { importFormatLabel, importStatusLine, resultLines } from "../../lib/import-text.js";
import { importsQuery } from "../../queries/import-queries.js";

const recentImports = 5;

export function ImportSetting() {
  const overlays = useOverlays();
  const imports = useQuery(importsQuery);
  const recent = imports.data?.imports.slice(0, recentImports) ?? [];

  return (
    <>
      <SettingsRow
        label="Import bookmarks"
        description="Bring your bookmarks from a browser, Raindrop, Pocket, Instapaper or Readwise. HTML and CSV files."
      >
        <Button size="sm" icon="upload" onClick={() => overlays.openImport()}>
          Import…
        </Button>
      </SettingsRow>
      {recent.length > 0 && (
        <ul aria-label="Recent imports" className="flex flex-col gap-1 border-b py-3">
          {recent.map((entry) => {
            const results = entry.results ? resultLines(entry.results).join(" · ") : "";
            return (
              <li key={entry.id} className="flex items-baseline gap-3 text-sm">
                <Link
                  to="/settings/imports/$importId"
                  params={{ importId: entry.id }}
                  className="min-w-0 truncate text-primary no-underline hover:underline"
                >
                  {entry.filename}
                </Link>
                <span className="min-w-0 flex-1 truncate text-tertiary text-xs">
                  {[importFormatLabel(entry), importStatusLine(entry), results]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className="shrink-0 text-tertiary text-xs">
                  {formatDateTime(entry.createdAt)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
