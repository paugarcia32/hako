import { Button, Select, SettingsRow, Switch } from "@hako/ui";

const noop = () => {};

export const WithControls = () => (
  <div style={{ maxWidth: 720 }}>
    <SettingsRow label="Theme" description="Follow your system, or pick one for this browser.">
      <Select
        value="system"
        onValueChange={noop}
        aria-label="Theme"
        options={[
          { value: "system", label: "System" },
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
        ]}
      />
    </SettingsRow>
    <SettingsRow
      labelId="fetch-label"
      label="Fetch full text"
      description="Download the readable text of every new link in the background."
    >
      <Switch checked onCheckedChange={noop} aria-labelledby="fetch-label" />
    </SettingsRow>
    <SettingsRow
      label="Export library"
      description="A ZIP with every item, note and tag as JSON and Markdown."
    >
      <Button icon="upload">Export…</Button>
    </SettingsRow>
  </div>
);

export const LabelOnly = () => (
  <div style={{ maxWidth: 720 }}>
    <SettingsRow label="Signed in as pau" description="Single-user instance · since 3 Mar 2026" />
  </div>
);
