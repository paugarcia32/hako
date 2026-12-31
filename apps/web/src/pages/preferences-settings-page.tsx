import { DefaultLayoutSetting } from "../components/settings/default-layout-setting.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";

export function PreferencesSettingsPage() {
  return (
    <>
      <SettingsPageHeader
        title="Preferences"
        description="How Hako works for you, on every device you sign in to."
      />
      <DefaultLayoutSetting />
    </>
  );
}
