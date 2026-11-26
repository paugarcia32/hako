import { OpmlImportSetting } from "../components/feeds/feed-settings.js";
import { ImportSetting } from "../components/imports/import-setting.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";

export function ImportSettingsPage() {
  return (
    <>
      <SettingsPageHeader
        title="Import"
        description="Bring in bookmarks and feed subscriptions from other tools."
      />
      <div className="flex flex-col">
        <ImportSetting />
        <OpmlImportSetting />
      </div>
    </>
  );
}
