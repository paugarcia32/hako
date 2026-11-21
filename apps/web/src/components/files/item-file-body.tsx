import { type ItemDetail, isImageKind } from "@hako/schemas";
import { Skeleton } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { hako } from "../../lib/hako-client.js";
import { MarkdownContent } from "../items/markdown-content.js";

// The PDF viewer is only loaded for items that are PDFs.
const PdfViewer = lazy(() =>
  import("./pdf-viewer.js").then((module) => ({ default: module.PdfViewer })),
);

type Props = { item: ItemDetail };

// The original file of a file item, shown as it is: a PDF in the viewer, an image at full width,
// Markdown rendered, plain text as written.
export function ItemFileBody({ item }: Props) {
  const file = item.file;
  if (!file) return null;
  const url = hako.items.fileUrl(item.id);

  if (file.kind === "pdf") {
    return (
      <Suspense fallback={<Skeleton className="aspect-[3/4] w-full" />}>
        <PdfViewer url={url} {...(file.originUrl && { sourceUrl: file.originUrl })} />
      </Suspense>
    );
  }
  if (isImageKind(file.kind)) {
    return (
      <img
        src={url}
        alt={item.title}
        className="max-h-[70vh] self-start rounded-lg border object-contain"
      />
    );
  }
  return <TextFile itemId={item.id} kind={file.kind} />;
}

function TextFile({ itemId, kind }: { itemId: string; kind: "md" | "txt" }) {
  const text = useQuery({
    queryKey: ["item-file-text", itemId],
    queryFn: ({ signal }) => hako.items.fileText(itemId, signal),
  });
  if (text.isPending) return <Skeleton variant="text" lines={6} />;
  if (text.isError) return <p className="text-danger text-sm">This file could not be read.</p>;
  if (kind === "md") return <MarkdownContent markdown={text.data} />;
  return (
    <pre className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed">
      {text.data}
    </pre>
  );
}
