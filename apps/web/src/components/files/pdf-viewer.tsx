import "pdfjs-dist/web/pdf_viewer.css";
import { Button, Icon, Skeleton } from "@hako/ui";
import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentProxy,
  type PDFPageProxy,
  TextLayer,
} from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.mjs?url";
import { useEffect, useRef, useState } from "react";
import type { PdfPageSize } from "../../models/pdf-page-size.js";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type Props = {
  // Same origin: the session cookie goes with it.
  url: string;
  // Where the file was saved from, when it came from a URL.
  sourceUrl?: string;
};

const zoomLevels = [
  { label: "Fit width", value: 0 },
  { label: "100%", value: 1 },
  { label: "150%", value: 1.5 },
  { label: "200%", value: 2 },
] as const;

// Reads a PDF in the page itself: pages are drawn when they scroll into view, and the text layer
// keeps text selectable. Scripts in the PDF never run.
export function PdfViewer({ url, sourceUrl }: Props) {
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [error, setError] = useState(false);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState<number>(0);
  const [width, setWidth] = useState(0);
  const [natural, setNatural] = useState<PdfPageSize>();
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Strict Mode mounts twice: the first load is destroyed, and its failure must not show.
    let cancelled = false;
    const task = getDocument({ url });
    task.promise
      .then(async (loaded) => {
        const first = await loaded.getPage(1);
        const { width, height } = first.getViewport({ scale: 1 });
        if (cancelled) return;
        setNatural({ width, height });
        setDoc(loaded);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
      void task.destroy();
    };
  }, [url]);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [doc]);

  // Pages change height with the zoom: the page being read is scrolled back into view once the
  // new sizes are laid out.
  function changeZoom(next: number) {
    setZoom(next);
    requestAnimationFrame(() => {
      document.getElementById(`pdf-page-${page}`)?.scrollIntoView({ block: "start" });
    });
  }

  function goTo(number: number) {
    if (!doc) return;
    const next = Math.min(Math.max(number, 1), doc.numPages);
    document.getElementById(`pdf-page-${next}`)?.scrollIntoView({ block: "start" });
    setPage(next);
  }

  if (error) {
    return <p className="text-danger text-sm">This PDF could not be shown. Download it instead.</p>;
  }
  if (!doc || !natural) return <Skeleton className="aspect-[3/4] w-full" />;

  const pageWidth = zoom === 0 ? width : Math.round(natural.width * zoom);
  const placeholderHeight = Math.round((pageWidth * natural.height) / natural.width);

  return (
    <section aria-label="PDF" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Button variant="ghost" onClick={() => goTo(page - 1)} disabled={page <= 1}>
          Previous
        </Button>
        <span className="tabular-nums text-secondary">
          {page} / {doc.numPages}
        </span>
        <Button variant="ghost" onClick={() => goTo(page + 1)} disabled={page >= doc.numPages}>
          Next
        </Button>
        <span className="ml-auto flex items-center gap-1">
          {zoomLevels.map((level) => (
            <Button
              key={level.label}
              variant={zoom === level.value ? "secondary" : "ghost"}
              onClick={() => changeZoom(level.value)}
              aria-pressed={zoom === level.value}
            >
              {level.label}
            </Button>
          ))}
        </span>
        <a
          href={url}
          download
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-secondary no-underline hover:bg-hover hover:text-primary"
        >
          <Icon name="download" size="nav" />
          Download
        </a>
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-secondary no-underline hover:bg-hover hover:text-primary"
          >
            <Icon name="external" size="nav" />
            Open source
          </a>
        )}
      </div>
      <div ref={frame} className="flex flex-col gap-4 overflow-x-auto rounded-lg border bg-app p-3">
        {width > 0 &&
          Array.from({ length: doc.numPages }, (_, index) => (
            <PdfPage
              key={index + 1}
              doc={doc}
              number={index + 1}
              width={pageWidth}
              placeholderHeight={placeholderHeight}
              onVisible={setPage}
            />
          ))}
      </div>
    </section>
  );
}

type PageProps = {
  doc: PDFDocumentProxy;
  number: number;
  width: number;
  placeholderHeight: number;
  onVisible(number: number): void;
};

const firstPagesDrawn = 2;

// A page is drawn once it is near the viewport; the page number follows the one crossing the middle of it.
function PdfPage({ doc, number, width, placeholderHeight, onVisible }: PageProps) {
  const box = useRef<HTMLDivElement>(null);
  // The first pages are drawn at once, so the file shows before the observer has reported.
  const [near, setNear] = useState(number <= firstPagesDrawn);
  const [drawn, setDrawn] = useState<PdfPageSize>();

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setNear(entry.isIntersecting);
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) onVisible(number);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [number, onVisible]);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    let render: ReturnType<PDFPageProxy["render"]> | undefined;
    let text: TextLayer | undefined;
    void doc.getPage(number).then(async (pdfPage: PDFPageProxy) => {
      if (cancelled || !box.current) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const scale = width / base.width;
      const viewport = pdfPage.getViewport({ scale });
      setDrawn({ width, height: viewport.height });
      const dpr = window.devicePixelRatio || 1;
      const canvas = box.current.querySelector("canvas");
      const layer = box.current.querySelector<HTMLDivElement>(".textLayer");
      if (!canvas || !layer) return;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      const context = canvas.getContext("2d");
      if (!context) return;
      render = pdfPage.render({
        canvas,
        canvasContext: context,
        viewport,
        transform: [dpr, 0, 0, dpr, 0, 0],
      });
      await render.promise.catch(() => undefined);
      if (cancelled) return;
      layer.replaceChildren();
      text = new TextLayer({
        textContentSource: pdfPage.streamTextContent(),
        container: layer,
        viewport,
      });
      await text.render();
    });
    return () => {
      cancelled = true;
      render?.cancel();
      text?.cancel();
    };
  }, [near, doc, number, width]);

  const height = drawn?.width === width ? drawn.height : placeholderHeight;

  return (
    <div
      id={`pdf-page-${number}`}
      ref={box}
      className="relative mx-auto shrink-0 bg-paper shadow-sm"
      style={{ width, height }}
      data-page={number}
    >
      <canvas className="block" style={{ width, height }} />
      <div className="textLayer absolute inset-0" />
    </div>
  );
}
