import type { RefObject } from "react";

export type TagRename = {
  name: string;
  change(name: string): void;
  error: string | undefined;
  existing: { id: string; name: string } | undefined;
  busy: boolean;
  field: RefObject<HTMLInputElement | null>;
  save(): Promise<void>;
  stop(): void;
};
