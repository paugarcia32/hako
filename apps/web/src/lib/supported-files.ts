import { extensionsOfKind, fileKindImages, fileKinds, mimeOfKind } from "@hako/schemas";

// What the server reads (see `sniffFileKind`). The browser's check only saves a round trip: the
// server checks the content again.
const extensions = fileKinds.flatMap((kind) => extensionsOfKind[kind]);
const imageMimes = fileKindImages.map((kind) => mimeOfKind[kind]);

export const supportedFilesAccept = [
  ...fileKinds.map((kind) => mimeOfKind[kind]),
  ...extensions.map((extension) => `.${extension}`),
].join(",");

export function isSupportedFile(file: File): boolean {
  if (file.type.startsWith("image/")) return imageMimes.includes(file.type);
  const extension = file.name.toLowerCase().split(".").at(-1) ?? "";
  return file.type === mimeOfKind.pdf || extensions.includes(extension);
}
