import { z } from "zod";

// The files Hako reads. `fileKinds` in @hako/db repeats the list for its column (db imports no
// other package); a core test keeps the two equal.
export const fileKinds = ["pdf", "png", "jpeg", "webp", "gif", "md", "txt"] as const;
export const FileKind = z.enum(fileKinds);
export type FileKind = z.infer<typeof FileKind>;

export const fileKindImages = ["png", "jpeg", "webp", "gif"] as const satisfies readonly FileKind[];
export type ImageFileKind = (typeof fileKindImages)[number];

export function isImageKind(kind: FileKind): kind is ImageFileKind {
  return (fileKindImages as readonly FileKind[]).includes(kind);
}

export const mimeOfKind: Record<FileKind, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  md: "text/markdown",
  txt: "text/plain",
};

// Every extension a kind is known by: the first is the one Hako gives it.
export const extensionsOfKind: Record<FileKind, readonly string[]> = {
  pdf: ["pdf"],
  png: ["png"],
  jpeg: ["jpg", "jpeg"],
  webp: ["webp"],
  gif: ["gif"],
  md: ["md", "markdown"],
  txt: ["txt"],
};
