import type { Upload } from "./upload.js";

export type UploadsApi = {
  uploads: Upload[];
  retry(id: string): void;
  dismiss(id: string): void;
  // The list now shows these items, so their upload rows can go.
  settle(ids: string[]): void;
};
