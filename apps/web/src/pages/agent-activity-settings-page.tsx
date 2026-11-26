import { AgentActivityContent } from "../components/settings/agent-activity-content.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";

export function AgentActivitySettingsPage() {
  return (
    <>
      <SettingsPageHeader
        title="Agent activity"
        description="Everything your API keys did, grouped by session. Any change can be undone, one action or a whole session at a time."
      />
      <AgentActivityContent />
    </>
  );
}
