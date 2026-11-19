import type { DefaultSmartView } from "./models/default-smart-view.js";

export const defaultSmartViews: DefaultSmartView[] = [
  { name: "Unread articles", query: "type:article status:inbox", icon: "filter" },
  { name: "Videos to watch", query: "type:video status:inbox", icon: "video" },
  { name: "Untagged", query: "is:untagged -status:archived", icon: "filter" },
  { name: "Added by agents", query: "source:agent", icon: "agent" },
  { name: "Failed to fetch", query: "is:failed", icon: "warning" },
];
