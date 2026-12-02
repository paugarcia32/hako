import type { DropPlan, SkippedFile } from "../models/drop-plan.js";
import { isImportFile } from "./file-intake-route.js";
import { isSupportedFile } from "./supported-files.js";

const supportedKinds = "only PDF, images, Markdown or text";

export function planDrop(files: File[], maxFileMb: number): DropPlan {
  const importFile = files.find(isImportFile);
  if (importFile) return { importFile, uploads: [], skipped: [] };
  const uploads: File[] = [];
  const skipped: SkippedFile[] = [];
  for (const file of files) {
    if (!isSupportedFile(file)) skipped.push({ file, reason: "unsupported" });
    else if (file.size > maxFileMb * 1024 * 1024) skipped.push({ file, reason: "too-large" });
    else uploads.push(file);
  }
  return { uploads, skipped };
}

// "Skipped report.zip · only PDF, images, Markdown or text".
export function skippedMessage(skipped: SkippedFile[], maxFileMb: number): string {
  const [first] = skipped;
  if (skipped.length === 1 && first) {
    const why = first.reason === "too-large" ? `over ${maxFileMb} MB` : supportedKinds;
    return `Skipped ${first.file.name} · ${why}`;
  }
  return `Skipped ${skipped.length} files · ${supportedKinds}, up to ${maxFileMb} MB each`;
}
