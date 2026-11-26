import type { FileIntakeRoute } from "../models/file-intake-route.js";
import { isSupportedFile } from "./supported-files.js";

const importExtensions = [".html", ".htm", ".csv", ".json"];

export const importFilesAccept = importExtensions.join(",");

export function isImportFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return importExtensions.some((extension) => name.endsWith(extension));
}

// Bookmark exports open the Import page; any other readable file opens the add file dialog.
export function routeFileIntake(files: File[]): FileIntakeRoute | undefined {
  const bookmarks = files.find(isImportFile);
  if (bookmarks) return { kind: "import", file: bookmarks };
  const supported = files.find(isSupportedFile);
  if (supported) return { kind: "file", file: supported };
  const [first] = files;
  return first ? { kind: "unsupported", file: first } : undefined;
}
