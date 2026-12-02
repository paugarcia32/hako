import type { UploadTarget } from "./upload-target.js";

export type Upload = {
  id: string;
  file: File;
  // The page it was dropped on; only that page's list shows it.
  path: string;
  target: UploadTarget;
  loaded: number;
  total: number;
  // Set once the server saved it; the row gives way when the list has this item.
  itemId?: string;
  error?: string;
  // An object URL of the file, for images on the board.
  previewUrl?: string;
};
