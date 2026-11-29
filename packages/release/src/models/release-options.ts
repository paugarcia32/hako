import type { Git } from "./git.js";

export type ReleaseOptions = {
  root: string;
  git: Git;
  requested: string | undefined;
  dryRun: boolean;
  ask: (question: string) => Promise<string>;
  runChecks: () => boolean;
  write: (text: string) => void;
};
