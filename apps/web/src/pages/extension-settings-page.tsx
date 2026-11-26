import { ConnectExtension } from "../components/settings/connect-extension.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";

export function ExtensionSettingsPage() {
  return (
    <>
      <SettingsPageHeader
        title="Browser extension"
        description="Save pages to Hako with one click. Connecting creates an API key for the extension."
      />
      <ConnectExtension />
    </>
  );
}
