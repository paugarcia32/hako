import { FeedRefreshSetting } from "../components/feeds/feed-settings.js";
import { ArchiveFallbackSetting } from "../components/settings/archive-fallback-setting.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";

export function FetchingSettingsPage() {
  return (
    <>
      <SettingsPageHeader
        title="Fetching"
        description="How Hako reads saved pages and keeps your feeds up to date."
      />
      <div className="flex flex-col">
        <ArchiveFallbackSetting />
        <FeedRefreshSetting />
      </div>
    </>
  );
}
