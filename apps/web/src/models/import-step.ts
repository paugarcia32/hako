export type ImportStep = {
  key: "read" | "add" | "fetch";
  state: "done" | "active" | "waiting";
  title: string;
  detail: string;
  progress?: number;
  // How long a finished step took, e.g. "2s".
  duration?: string;
  failedText?: string;
};
