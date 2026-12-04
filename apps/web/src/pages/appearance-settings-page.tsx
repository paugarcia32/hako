import { OriginMarkerSettings } from "../components/settings/origin-marker-settings.js";
import { SettingsGroup } from "../components/settings/settings-group.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";
import { ThemePicker } from "../components/settings/theme-picker.js";
import { useTheme } from "../lib/app-context.js";

export function AppearanceSettingsPage() {
  const theme = useTheme();

  return (
    <div className="flex flex-col gap-8">
      <SettingsPageHeader title="Appearance" description="How Hako looks on this device." />
      <SettingsGroup title="Theme">
        <ThemePicker value={theme.choice} onChange={theme.setChoice} />
      </SettingsGroup>
      <SettingsGroup title="Who added an item">
        <OriginMarkerSettings />
      </SettingsGroup>
    </div>
  );
}
