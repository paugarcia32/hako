import type { ItemTypeName } from "@hako/ui";
import { formatBytes } from "@hako/ui/format";
import type { Upload } from "../models/upload.js";

export function uploadType(file: File): ItemTypeName {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
    ? "pdf"
    : "file";
}

// "Uploading · 1.2 MB of 2.4 MB", then "Processing…" once the server has it.
export function uploadStatus(upload: Upload): string {
  if (upload.itemId) return "Processing…";
  return `Uploading · ${formatBytes(upload.loaded)} of ${formatBytes(upload.total)}`;
}

export function uploadProgress(upload: Upload): number {
  return upload.total > 0 ? upload.loaded / upload.total : 0;
}
