export type ImportStep = {
  key: "read" | "add" | "fetch";
  state: "done" | "active" | "waiting";
  title: string;
  detail: string;
  // 0 to 1, only for the step that shows a bar.
  progress?: number;
  // How long a finished step took, e.g. "2s".
  duration?: string;
  // Shown in the danger color after the detail.
  failedText?: string;
};
