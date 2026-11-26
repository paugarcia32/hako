import { SettingsPageHeader } from "../components/settings/settings-page-header.js";
import { TrashRetentionSetting } from "../components/settings/trash-retention-setting.js";

export function TrashSettingsPage() {
  return (
    <>
      <SettingsPageHeader title="Trash" description="How long deleted items are kept." />
      <div className="flex flex-col">
        <TrashRetentionSetting />
      </div>
    </>
  );
}
