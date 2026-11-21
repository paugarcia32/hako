import { extensionsOfKind, type FileKind } from "@hako/schemas";

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0): boolean =>
  signature.every((byte, i) => bytes[offset + i] === byte);

const textKinds = ["md", "txt"] as const satisfies readonly FileKind[];

// What the bytes are, not what the name or the browser says. Binary formats are recognized by
// their signature. Text has no signature: it must be valid UTF-8 with no NUL bytes, and the
// extension says whether it is Markdown or plain text.
export function sniffFileKind(bytes: Uint8Array, filename: string): FileKind | undefined {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8))
    return "webp";
  if (
    startsWith(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
    startsWith(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
  )
    return "gif";
  if (bytes.includes(0)) return undefined;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
  const extension = filename.toLowerCase().split(".").at(-1) ?? "";
  return textKinds.find((kind) => extensionsOfKind[kind].includes(extension));
}
