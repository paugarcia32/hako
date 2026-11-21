import { fetchError } from "../fetch/fetch-error.js";
import type { HttpResponse } from "../models/http-response.js";

// Reads the body up to `maxBytes`; the stream is cut off as soon as it goes over.
export async function readLimited(res: HttpResponse, maxBytes: number): Promise<Uint8Array> {
  const tooLarge = () => fetchError("fetch_too_large", "The file is too large", { maxBytes });
  if (Number(res.header("content-length") ?? 0) > maxBytes) {
    res.discard();
    throw tooLarge();
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.byteLength;
    if (size > maxBytes) {
      res.discard();
      throw tooLarge();
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
