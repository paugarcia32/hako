import { Button, Dialog, Input } from "@hako/ui";

const noop = () => {};

export const CreateKey = () => (
  <Dialog
    open
    onOpenChange={noop}
    title="Create API key"
    description="Agents use keys to read and save items. You will see the key once."
    actions={
      <>
        <Button variant="ghost" onClick={noop}>Cancel</Button>
        <Button variant="primary" onClick={noop}>Create key</Button>
      </>
    }
  >
    <Input label="Name" placeholder="research-bot" hint="Shown next to everything this key adds." />
  </Dialog>
);
