import { ExportSetting } from "../components/exports/export-setting.js";
import { OpmlExportSetting } from "../components/feeds/feed-settings.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";

export function ExportSettingsPage() {
  return (
    <>
      <SettingsPageHeader
        title="Export"
        description="Take your library and your feed subscriptions with you."
      />
      <div className="flex flex-col">
        <ExportSetting />
        <OpmlExportSetting />
      </div>
    </>
  );
}
