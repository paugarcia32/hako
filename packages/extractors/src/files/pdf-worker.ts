import { parentPort } from "node:worker_threads";
import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PdfWorkerError } from "../models/pdf-worker-error.js";
import type { PdfWorkerRequest } from "../models/pdf-worker-request.js";
import type { PdfWorkerResponse } from "../models/pdf-worker-response.js";
import type { PdfWorkerResult } from "../models/pdf-worker-result.js";

// Only type imports from this repo: the file also runs as plain `.ts` under Node's type stripping
// (tests), where a relative `.js` import would not resolve.
const pointsPerInch = 72;

// A PDF is data, not a program: no font loading, no system fonts. (pdf.js 6 has no `eval` path
// left, so there is no `isEvalSupported` to turn off.)
const safeOptions = {
  disableFontFace: true,
  useSystemFonts: false,
  verbosity: 0,
} as const;

const port = parentPort;
if (!port) throw new Error("pdf-worker must run in a worker thread");

let doc: Awaited<ReturnType<typeof getDocument>["promise"]> | undefined;

port.on("message", (request: PdfWorkerRequest) => {
  handle(request).then(
    (result) => {
      const transfer = result.type === "png" ? [result.png.buffer] : [];
      const response: PdfWorkerResponse = { id: request.id, ok: true, result };
      port.postMessage(response, transfer);
    },
    (err: unknown) => {
      const response: PdfWorkerResponse = { id: request.id, ok: false, error: describe(err) };
      port.postMessage(response);
    },
  );
});

async function handle(request: PdfWorkerRequest): Promise<PdfWorkerResult> {
  if (request.type === "open") return open(request.bytes);
  const current = doc;
  if (!current) throw new Error("No document is open");
  switch (request.type) {
    case "title":
      return { type: "title", ...optionalTitle(await readTitle(current)) };
    case "pageText":
      return { type: "pageText", text: await readPageText(current, request.page) };
    case "readText": {
      const pages: string[] = [];
      for (let page = 1; page <= current.numPages; page++) {
        pages.push(await readPageText(current, page));
      }
      return { type: "readText", pages, ...optionalTitle(await readTitle(current)) };
    }
    case "render":
      return { type: "png", png: await render(current, request.page, request.dpi) };
  }
}

async function open(bytes: Uint8Array<ArrayBuffer>): Promise<PdfWorkerResult> {
  const opening = getDocument({ ...safeOptions, data: bytes });
  try {
    const opened = await opening.promise;
    doc = opened;
    return { type: "opened", pages: opened.numPages };
  } catch (err) {
    await opening.destroy();
    throw err;
  }
}

type Doc = NonNullable<typeof doc>;

function optionalTitle(title: string | undefined): { title?: string } {
  return title ? { title } : {};
}

async function readTitle(current: Doc): Promise<string | undefined> {
  const info = (await current.getMetadata()).info as { Title?: unknown } | undefined;
  const title = typeof info?.Title === "string" ? info.Title.trim() : "";
  return title || undefined;
}

async function readPageText(current: Doc, number: number): Promise<string> {
  const page = await current.getPage(number);
  const content = await page.getTextContent();
  return joinText(content.items);
}

async function render(current: Doc, number: number, dpi: number): Promise<Uint8Array<ArrayBuffer>> {
  const page = await current.getPage(number);
  const viewport = page.getViewport({ scale: dpi / pointsPerInch });
  const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  await page.render({
    canvas: canvas as never,
    canvasContext: canvas.getContext("2d") as never,
    viewport,
  }).promise;
  const png = canvas.toBuffer("image/png");
  const copy = new Uint8Array(png.length);
  copy.set(png);
  return copy;
}

type TextItem = { str?: string; hasEOL?: boolean };

// Text items are fragments; a line break in the PDF is marked by `hasEOL`.
function joinText(items: unknown[]): string {
  let text = "";
  for (const item of items as TextItem[]) {
    if (typeof item.str !== "string") continue;
    text += item.str;
    text += item.hasEOL ? "\n" : " ";
  }
  return text
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function describe(err: unknown): PdfWorkerError {
  return {
    code: "file_unreadable",
    message: "This file could not be read",
    details: {},
    cause: err instanceof Error ? err.message : String(err),
  };
}
