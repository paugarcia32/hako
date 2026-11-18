import { EmptyState, Tabs, TabsPanel } from "@hako/ui";

const noop = () => {};

export const InsideTabs = () => (
  <div style={{ maxWidth: 640 }}>
    <Tabs
      label="API keys"
      value="active"
      onValueChange={noop}
      tabs={[
        { value: "active", label: "Active", count: 0 },
        { value: "revoked", label: "Revoked", count: 2 },
      ]}
    >
      <TabsPanel value="active">
        <EmptyState icon="key" title="No active keys" description="Create a key to let an agent read and save items." />
      </TabsPanel>
    </Tabs>
  </div>
);
