import { Worker } from "node:worker_threads";
import { ValidationError } from "@hako/errors";
import { withTimeout } from "../limits/with-timeout.js";
import type { PdfDocument } from "../models/pdf-document.js";
import type { PdfPendingCall } from "../models/pdf-pending-call.js";
import type { PdfWorkerError } from "../models/pdf-worker-error.js";
import type { PdfWorkerRequest } from "../models/pdf-worker-request.js";
import type { PdfWorkerResponse } from "../models/pdf-worker-response.js";
import type { PdfWorkerResult } from "../models/pdf-worker-result.js";
import { fileUnreadable, pdfPageTimeout, pdfTimeout } from "./file-errors.js";

// Compiled, the worker sits next to this file as `.js`; from `src/` (dev, tests) it is the `.ts`,
// which Node runs by itself (type stripping) or through the tsx loader the process already has.
const workerFile = new URL(
  import.meta.url.endsWith(".ts") ? "./pdf-worker.ts" : "./pdf-worker.js",
  import.meta.url,
);

// pdf.js parses and draws in a worker thread, so a heavy PDF never blocks this thread and a
// timeout can really stop it. A worker stopped by a timeout is replaced on the next call.
// `timeoutMs` bounds opening (parsing the document's structure); past it the worker is stopped
// and the call fails with `pdf_timeout`.
export async function openPdf(
  bytes: Uint8Array,
  { timeoutMs }: { timeoutMs?: number } = {},
): Promise<PdfDocument> {
  const source = bytes.slice();
  let worker: Worker | undefined;
  let ready: Promise<Worker> | undefined;
  let nextId = 0;
  let destroyed = false;
  let pages = 0;
  const pending = new Map<number, PdfPendingCall>();

  if (timeoutMs === undefined) await ensure();
  else {
    await withTimeout(ensure(), timeoutMs, async () => {
      destroyed = true;
      await stop();
      return pdfTimeout(timeoutMs);
    });
  }

  return {
    pages,

    async title() {
      const result = await call((id) => ({ id, type: "title" }));
      if (result.type !== "title") throw unexpected();
      return result.title;
    },

    async pageText(page) {
      const result = await call((id) => ({ id, type: "pageText", page }));
      if (result.type !== "pageText") throw unexpected();
      return result.text;
    },

    async readText() {
      const result = await call((id) => ({ id, type: "readText" }));
      if (result.type !== "readText") throw unexpected();
      return result.title ? { pages: result.pages, title: result.title } : { pages: result.pages };
    },

    async renderPage(page, { dpi, timeoutMs }) {
      const rendering = call((id) => ({ id, type: "render", page, dpi }));
      const result = await withTimeout(rendering, timeoutMs, async () => {
        await stop();
        return pdfPageTimeout(page);
      });
      if (result.type !== "png") throw unexpected();
      return result.png;
    },

    destroy: async () => {
      destroyed = true;
      await stop();
    },
  };

  function ensure(): Promise<Worker> {
    if (destroyed) return Promise.reject(fileUnreadable(new Error("The PDF was closed")));
    ready ??= boot().catch(async (err: unknown) => {
      await stop();
      throw err;
    });
    return ready;
  }

  async function boot(): Promise<Worker> {
    const created = new Worker(workerFile);
    worker = created;
    created.on("message", onMessage);
    created.on("error", (err) => onLost(created, err));
    created.on("exit", (code) => onLost(created, new Error(`pdf worker exited (${code})`)));
    const opened = await send(created, (id) => ({ id, type: "open", bytes: source.slice() }));
    if (opened.type !== "opened") throw unexpected();
    pages = opened.pages;
    return created;
  }

  async function call(build: (id: number) => PdfWorkerRequest): Promise<PdfWorkerResult> {
    return send(await ensure(), build);
  }

  function send(target: Worker, build: (id: number) => PdfWorkerRequest): Promise<PdfWorkerResult> {
    const id = nextId++;
    const request = build(id);
    return new Promise<PdfWorkerResult>((resolve, reject) => {
      pending.set(id, { resolve, reject });
      if (request.type === "open") target.postMessage(request, [request.bytes.buffer]);
      else target.postMessage(request);
    });
  }

  function onMessage(response: PdfWorkerResponse): void {
    const waiting = pending.get(response.id);
    if (!waiting) return;
    pending.delete(response.id);
    if (response.ok) waiting.resolve(response.result);
    else waiting.reject(rebuild(response.error));
  }

  function onLost(lost: Worker, err: Error): void {
    if (worker !== lost) return;
    worker = undefined;
    ready = undefined;
    const calls = [...pending.values()];
    pending.clear();
    for (const waiting of calls) waiting.reject(fileUnreadable(err));
  }

  // Calls in flight are dropped, not rejected: the caller already settled with its own error.
  async function stop(): Promise<void> {
    const stopped = worker;
    worker = undefined;
    ready = undefined;
    pending.clear();
    if (stopped) {
      stopped.removeAllListeners();
      stopped.on("error", () => {});
      await stopped.terminate();
    }
  }
}

function rebuild(error: PdfWorkerError): ValidationError {
  const cause = error.cause ? new Error(error.cause) : undefined;
  return new ValidationError(error.code, error.message, error.details, { cause });
}

function unexpected(): Error {
  return fileUnreadable(new Error("Unexpected answer from the PDF worker"));
}
