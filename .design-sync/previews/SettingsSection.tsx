import { Button, Select, SettingsRow, SettingsSection, Switch } from "@hako/ui";

const noop = () => {};

export const Library = () => (
  <div style={{ maxWidth: 720 }}>
    <SettingsSection title="Library" description="How new items are saved and fetched.">
      <SettingsRow label="Default status" description="Where new items start.">
        <Select
          aria-label="Default status"
          value="inbox"
          onValueChange={noop}
          options={[{ value: "inbox", label: "Inbox" }, { value: "read", label: "Read" }]}
        />
      </SettingsRow>
      <SettingsRow labelId="tags-label" label="Suggest tags" description="Agents may propose tags; you accept or reject each one.">
        <Switch checked onCheckedChange={noop} aria-labelledby="tags-label" />
      </SettingsRow>
      <SettingsRow label="Empty archive" description="Permanently delete 1,017 archived items.">
        <Button variant="danger" icon="trash">Empty archive…</Button>
      </SettingsRow>
    </SettingsSection>
  </div>
);
