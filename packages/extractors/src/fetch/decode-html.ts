import { TextDecoder } from "node:util";

const sniffBytes = 2048;
const metaCharset = /<meta[^>]+charset\s*=\s*["']?\s*([\w-]+)/i;

function charsetOf(contentType: string | undefined): string | undefined {
  return contentType?.match(/charset\s*=\s*"?([\w-]+)/i)?.[1];
}

function decoderFor(label: string | undefined): TextDecoder {
  if (label) {
    try {
      return new TextDecoder(label);
    } catch {
      // Unknown charset label: fall back to UTF-8 like browsers do.
    }
  }
  return new TextDecoder("utf-8");
}

export function decodeHtml(bytes: Uint8Array, contentType: string | undefined): string {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, sniffBytes));
  const label = charsetOf(contentType) ?? head.match(metaCharset)?.[1];
  return decoderFor(label).decode(bytes);
}
