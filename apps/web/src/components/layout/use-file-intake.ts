import { useEffect } from "react";
import { routeFileIntake } from "../../lib/file-intake-route.js";
import { isTypingTarget } from "../../lib/is-typing-target.js";
import type { FileIntakeOptions } from "../../models/file-intake-options.js";

// A file dropped on the window, or pasted outside a text field, is handed to `onImportFile` (a
// bookmarks export), `onFile` (the first one Hako reads) or, when none is readable, to `onUnsupported`. A drop another area already took
// (defaultPrevented) is left alone; any other drop of files is stopped so the browser stays here.
export function useFileIntake({ onFile, onImportFile, onUnsupported }: FileIntakeOptions) {
  useEffect(() => {
    const take = (files: File[]) => {
      const route = routeFileIntake(files);
      if (route?.kind === "import") onImportFile(route.file);
      else if (route?.kind === "file") onFile(route.file);
      else if (route) onUnsupported(route.file);
    };
    const onDragOver = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
    };
    const onDrop = (event: DragEvent) => {
      if (event.defaultPrevented) return;
      const files = [...(event.dataTransfer?.files ?? [])];
      if (files.length === 0) return;
      event.preventDefault();
      take(files);
    };
    const onPaste = (event: ClipboardEvent) => {
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      const files = [...(event.clipboardData?.files ?? [])];
      if (files.length === 0) return;
      event.preventDefault();
      take(files);
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("paste", onPaste);
    };
  }, [onFile, onImportFile, onUnsupported]);
}
