import type { Writable } from "node:stream";
import { Zip, ZipDeflate, ZipPassThrough } from "fflate";
import type { ZipWriter } from "../models/zip-writer.js";

const write = (stream: Writable, chunk: Uint8Array): Promise<void> =>
  new Promise((resolve, reject) => {
    stream.write(chunk, (err) => (err ? reject(err) : resolve()));
  });

const end = (stream: Writable): Promise<void> =>
  new Promise((resolve) => {
    stream.end(resolve);
  });

export function createZipWriter(writable: Writable): ZipWriter {
  let queue: Promise<void> = Promise.resolve();
  let failure: Error | undefined;
  const zip = new Zip((err, chunk, final) => {
    if (err) {
      failure = err;
      return;
    }
    queue = queue.then(() => write(writable, chunk));
    if (final) queue = queue.then(() => end(writable));
  });
  const settle = async () => {
    await queue;
    if (failure) throw failure;
  };
  return {
    async addFile(name, bytes, { compress }) {
      const file = compress ? new ZipDeflate(name, { level: 6 }) : new ZipPassThrough(name);
      zip.add(file);
      file.push(bytes, true);
      await settle();
    },
    openFile(name, { compress }) {
      const file = compress ? new ZipDeflate(name, { level: 6 }) : new ZipPassThrough(name);
      zip.add(file);
      return {
        async write(bytes) {
          file.push(bytes);
          await settle();
        },
        async close() {
          file.push(new Uint8Array(0), true);
          await settle();
        },
      };
    },
    async finish() {
      zip.end();
      await settle();
    },
  };
}
