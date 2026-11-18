import { SegmentedControl } from "@hako/ui";

const noop = () => {};

export const Status = () => (
  <SegmentedControl
    label="Status"
    value="inbox"
    onValueChange={noop}
    options={[
      { value: "inbox", label: "Inbox", icon: "inbox" },
      { value: "read", label: "Read", icon: "check" },
      { value: "archived", label: "Archived", icon: "archive" },
    ]}
  />
);

export const ViewSwitch = () => (
  <SegmentedControl
    label="View"
    size="sm"
    value="list"
    onValueChange={noop}
    options={[
      { value: "list", icon: "list", ariaLabel: "List" },
      { value: "board", icon: "board", ariaLabel: "Board" },
    ]}
  />
);

export const WithCounts = () => (
  <SegmentedControl
    label="Entries"
    value="unread"
    onValueChange={noop}
    options={[
      { value: "unread", label: "Unread", count: 24 },
      { value: "all", label: "All", count: 312 },
    ]}
  />
);
