import { fileURLToPath } from "node:url";
import { createWorker, OEM, type Worker } from "tesseract.js";
import { withTimeout } from "../limits/with-timeout.js";
import type { OcrEngine } from "../models/ocr-engine.js";
import { ocrTimeout } from "./ocr-errors.js";

// Language data ships with the package (see `tessdata/`): the engine never downloads anything.
export const tessdataDir = fileURLToPath(new URL("../../tessdata", import.meta.url));

// The worker starts on first use and is kept for the process; `close` stops it. Calls are queued,
// so a timeout measures only its own work and restarting the worker cuts no other call short.
export function createOcrEngine({
  langs,
  dataDir = tessdataDir,
}: {
  langs: string[];
  dataDir?: string;
}): OcrEngine {
  let worker: Promise<Worker> | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  function ready(): Promise<Worker> {
    worker ??= createWorker(langs, OEM.LSTM_ONLY, {
      langPath: dataDir,
      gzip: true,
      cacheMethod: "none",
      logger: () => {},
    });
    return worker;
  }

  async function stop(): Promise<void> {
    if (!worker) return;
    const engine = await worker;
    worker = undefined;
    await engine.terminate();
  }

  async function read(png: Uint8Array, timeoutMs: number | undefined): Promise<string> {
    const engine = await ready();
    const work = engine.recognize(Buffer.from(png)).then(({ data }) => data.text.trim());
    if (timeoutMs === undefined) return work;
    return withTimeout(work, timeoutMs, async () => {
      await stop();
      return ocrTimeout(timeoutMs);
    });
  }

  return {
    recognize(png, options = {}) {
      const turn = queue.then(() => read(png, options.timeoutMs));
      queue = turn.catch(() => undefined);
      return turn;
    },

    async close() {
      await queue;
      await stop();
    },
  };
}
