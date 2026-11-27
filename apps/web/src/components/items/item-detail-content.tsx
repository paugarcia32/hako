import type { EditableField, ItemDetail, UpdateItemInput } from "@hako/schemas";
import {
  cx,
  EmptyState,
  Icon,
  IconButton,
  Menu,
  type MenuEntry,
  Skeleton,
  TypeIcon,
  useToast,
} from "@hako/ui";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useCommand } from "../../lib/app-context.js";
import { editableTitle } from "../../lib/editable-title.js";
import { errorMessage } from "../../lib/error-message.js";
import { domainOf } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import { useFindPassage } from "../../lib/use-find-passage.js";
import { useItemTarget } from "../../lib/use-item-target.js";
import { useYouTubePlayer } from "../../lib/use-youtube-player.js";
import { youtubeIdOf } from "../../lib/youtube-id-of.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { ItemFileBody } from "../files/item-file-body.js";
import { ChangeImageDialog } from "./change-image-dialog.js";
import { EditUrlDialog } from "./edit-url-dialog.js";
import { EditedMark } from "./edited-mark.js";
import { ItemFetchCard } from "./item-fetch-card.js";
import { ItemImageHeader } from "./item-image-header.js";
import { ItemMetaLine } from "./item-meta-line.js";
import { ItemNotes } from "./item-notes.js";
import { ItemProperties } from "./item-properties.js";
import { ItemTranscript } from "./item-transcript.js";
import { ItemVideoPlayer } from "./item-video-player.js";
import { MarkdownContent } from "./markdown-content.js";
import { PasteTextDialog } from "./paste-text-dialog.js";

type Props = { item: ItemDetail; onDeleted?(): void };

export function ItemDetailContent({ item, onDeleted }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const player = useYouTubePlayer();
  const { at, find } = useItemTarget();
  const article = useRef<HTMLElement>(null);
  const [title, setTitle] = useState(editableTitle(item));
  const [description, setDescription] = useState(item.description ?? "");
  const [shown, setShown] = useState({ title: item.title, description: item.description });
  // A save or a fetch changes the item under the open fields; remounting would reload the player.
  if (shown.title !== item.title || shown.description !== item.description) {
    setShown({ title: item.title, description: item.description });
    setTitle(editableTitle(item));
    setDescription(item.description ?? "");
  }
  const [editingUrl, setEditingUrl] = useState(false);
  const [pastingText, setPastingText] = useState(false);
  const [changingImage, setChangingImage] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const edited = new Set(item.editedFields);
  const videoId = item.type === "video" ? youtubeIdOf(item.url) : undefined;
  const seek = videoId ? player.seekTo : undefined;
  const { ready, seekPaused } = player;
  const canSeek = videoId !== undefined;
  useEffect(() => {
    if (at !== undefined && canSeek && ready) seekPaused(at);
  }, [at, canSeek, ready, seekPaused]);
  useFindPassage(article, find);
  const setContent = useLibraryMutation(
    (markdown: string, mutation) => hako.items.setContent(item.id, markdown, mutation),
    {},
  );
  // Not undoable (the fetch replaces the values), so a plain toast instead of Undo.
  const resetFields = useLibraryMutation((fields: EditableField[], mutation) =>
    hako.items.resetFields(item.id, fields, mutation),
  );
  const setImage = useLibraryMutation(
    (image: Blob | { url: string }, mutation) => hako.items.setImage(item.id, image, mutation),
    {},
  );
  const removeImage = useLibraryMutation(
    (_: undefined, mutation) => hako.items.removeImage(item.id, mutation),
    {},
  );
  const update = useLibraryMutation(
    (patch: UpdateItemInput, mutation) => hako.items.update(item.id, patch, mutation),
    {},
  );
  const retry = useLibraryMutation((_: undefined, mutation) =>
    hako.items.refetch(item.id, mutation),
  );
  const remove = useLibraryMutation(
    (_: undefined, mutation) => hako.items.delete(item.id, mutation),
    {
      openTrash: true,
    },
  );

  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });

  function save(patch: UpdateItemInput) {
    update.mutate(patch, { onError: showError });
  }

  function saveTitle() {
    const trimmed = title.trim();
    if (!trimmed) setTitle(editableTitle(item));
    else if (trimmed !== item.title) save({ title: trimmed });
  }

  function saveDescription() {
    const trimmed = description.trim();
    if (trimmed !== (item.description ?? "")) save({ description: trimmed || null });
  }

  function restoreFetched(field: EditableField) {
    resetFields.mutate([field], {
      onSuccess: () => toast.show({ message: "Fetching the original again" }),
      onError: showError,
    });
  }

  function fetchAgain() {
    retry.mutate(undefined, { onError: showError });
  }

  // The file is served by Hako with its own name; a download keeps that name.
  function downloadFile() {
    const link = document.createElement("a");
    link.href = hako.items.fileUrl(item.id);
    link.download = "";
    link.click();
  }

  function deleteImage() {
    removeImage.mutate(undefined, { onError: showError });
  }

  function deleteItem() {
    remove.mutate(undefined, {
      onSuccess: () => (onDeleted ? onDeleted() : void navigate({ to: "/" })),
      onError: showError,
    });
  }

  const hasText = item.contentMd !== undefined;
  const imageLabel = item.image ? "Change image…" : "Add image…";
  const pasteLabel = hasText ? "Replace the text…" : "Paste the text…";
  useCommand({
    id: "item-edit-url",
    group: "Item",
    label: "Edit URL…",
    icon: "link",
    run: () => setEditingUrl(true),
  });
  useCommand({
    id: "item-paste-text",
    group: "Item",
    label: pasteLabel,
    icon: "note",
    run: () => setPastingText(true),
  });
  useCommand({
    id: "item-change-image",
    group: "Item",
    label: imageLabel,
    icon: "upload",
    run: () => setChangingImage(true),
  });
  useCommand({
    id: "item-fetch-again",
    group: "Item",
    label: "Fetch again",
    icon: "refresh",
    run: fetchAgain,
  });

  const actions: MenuEntry[] = item.file
    ? [{ label: "Download file", icon: "download", onSelect: downloadFile }]
    : [
        { label: "Edit URL…", icon: "link", onSelect: () => setEditingUrl(true) },
        { label: pasteLabel, icon: "note", onSelect: () => setPastingText(true) },
        { label: imageLabel, icon: "upload", onSelect: () => setChangingImage(true) },
        ...(item.image
          ? [{ label: "Remove image", icon: "trash" as const, onSelect: deleteImage }]
          : []),
        ...(!item.image && edited.has("image")
          ? [
              {
                label: "Use the fetched image",
                icon: "refresh" as const,
                onSelect: () => restoreFetched("image"),
              },
            ]
          : []),
        { label: "Fetch again", icon: "refresh", onSelect: fetchAgain },
      ];
  actions.push(
    { type: "separator" },
    {
      label: "Delete",
      icon: "trash",
      danger: true,
      disabled: remove.isPending,
      onSelect: deleteItem,
    },
  );

  const showImage = item.image && !item.file && !videoId;
  const watchHref = item.type === "video" && !videoId ? item.url : undefined;
  const hasMedia = videoId !== undefined || showImage || watchHref !== undefined;

  return (
    <article ref={article} className="flex flex-col">
      {(videoId || showImage || watchHref) && (
        <div className="flex flex-col gap-2 px-6 pt-6">
          {videoId && <ItemVideoPlayer videoId={videoId} title={item.title} player={player} />}
          {showImage && item.image && (
            <ItemImageHeader
              image={item.image}
              edited={edited.has("image")}
              onChange={() => setChangingImage(true)}
              onRemove={deleteImage}
              onUseFetched={() => restoreFetched("image")}
            />
          )}
          {watchHref && (
            <a
              href={watchHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-fit items-center gap-1 text-secondary text-sm no-underline hover:text-primary hover:underline"
            >
              Watch on {item.siteName ?? domainOf(watchHref)}
              <Icon name="external" size="nav" />
            </a>
          )}
        </div>
      )}

      <div
        className={
          hasMedia
            ? "flex flex-col gap-4 border-b px-6 pt-4 pb-6"
            : "flex flex-col gap-4 border-b p-6"
        }
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <TypeIcon type={item.type} showLabel />
            <Menu
              align="end"
              trigger={<IconButton icon="more" label="More actions" />}
              items={actions}
            />
          </div>
          <textarea
            ref={titleRef}
            aria-label="Title"
            title="Click to edit the title"
            value={title}
            {...(item.untitled && item.url && { placeholder: item.url })}
            maxLength={500}
            rows={1}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
              }
              if (e.key === "Escape") setTitle(editableTitle(item));
            }}
            className={cx(
              "-mx-2 field-sizing-content resize-none rounded-md bg-transparent px-2 py-0.5 text-primary outline-none transition-colors duration-fast ease-out hover:bg-hover focus-visible:bg-surface focus-visible:ring-1 focus-visible:ring-focus-ring",
              item.untitled && title === ""
                ? "break-all font-mono text-base placeholder:text-primary"
                : "text-reader-h1",
            )}
          />
          {edited.has("title") && (
            <EditedMark field="title" onUseFetched={() => restoreFetched("title")} />
          )}
          <ItemMetaLine item={item} />
          <textarea
            aria-label="Description"
            placeholder="Add a description"
            value={description}
            maxLength={1000}
            rows={description ? 2 : 1}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={saveDescription}
            onKeyDown={(e) => {
              if (e.key === "Escape") setDescription(item.description ?? "");
            }}
            className="-mx-2 field-sizing-content resize-none rounded-md bg-transparent px-2 py-0.5 text-secondary text-sm outline-none transition-colors duration-fast ease-out placeholder:text-tertiary hover:bg-hover focus-visible:bg-surface focus-visible:ring-1 focus-visible:ring-focus-ring"
          />
          {edited.has("description") && (
            <EditedMark field="description" onUseFetched={() => restoreFetched("description")} />
          )}
        </div>

        <ItemFetchCard
          item={item}
          onEditItem={() => titleRef.current?.focus()}
          onPasteText={() => setPastingText(true)}
        />

        <ItemProperties item={item} onChange={save} />
      </div>

      <div className="border-b px-6 pt-4 pb-6">
        <ItemNotes itemId={item.id} {...(seek && { onSeek: seek })} />
      </div>

      {item.transcript && (
        <ItemTranscript
          language={item.transcript.language}
          isAutoGenerated={item.transcript.isAutoGenerated}
          segments={item.transcript.segments}
          chapters={item.transcript.chapters}
          currentTime={player.currentTime}
          {...(at !== undefined && { at })}
          {...(seek && { onSeek: seek })}
        />
      )}

      {item.file && (
        <div className="px-6 py-6">
          <ItemFileBody item={item} />
        </div>
      )}

      {item.contentMd ? (
        <div className="flex flex-col gap-2 px-6 py-6">
          {edited.has("content") && (
            <EditedMark field="text" onUseFetched={() => restoreFetched("content")} />
          )}
          <MarkdownContent markdown={item.contentMd} />
        </div>
      ) : item.fetchStatus === "pending" ? (
        <div className="px-6 py-6">
          <Skeleton variant="text" lines={6} />
        </div>
      ) : (
        !item.file &&
        !item.transcript && (
          <EmptyState
            icon="note"
            title="Nothing to read yet"
            description="The text shows up here once a fetch works, or after you paste it in."
            className="py-12"
          />
        )
      )}

      {item.url !== undefined && (
        <EditUrlDialog
          open={editingUrl}
          onOpenChange={setEditingUrl}
          url={item.url}
          onSave={(url) => update.mutateAsync({ url })}
        />
      )}
      <ChangeImageDialog
        open={changingImage}
        onOpenChange={setChangingImage}
        onSave={(image) => setImage.mutateAsync(image)}
      />
      <PasteTextDialog
        open={pastingText}
        onOpenChange={setPastingText}
        replaces={hasText}
        onSave={(markdown) => setContent.mutateAsync(markdown)}
      />
    </article>
  );
}
