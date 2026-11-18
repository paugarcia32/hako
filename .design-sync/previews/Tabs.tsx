import { SettingsRow, Tabs, TabsPanel } from "@hako/ui";

const noop = () => {};

export const SettingsTabs = () => (
  <div style={{ maxWidth: 640 }}>
    <Tabs
      label="Import"
      value="history"
      onValueChange={noop}
      tabs={[
        { value: "new", label: "New import" },
        { value: "history", label: "History", count: 3 },
      ]}
    >
      <TabsPanel value="history">
        <SettingsRow label="Pocket export · 3 Nov" description="1,204 imported · 37 duplicates skipped · 11 failed" />
        <SettingsRow label="Raindrop CSV · 12 Oct" description="318 imported" />
      </TabsPanel>
    </Tabs>
  </div>
);
