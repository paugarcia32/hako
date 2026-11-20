import type { ItemRecord } from "@hako/db";
import type { ImageSize } from "@hako/extractors";
import type { Actor } from "../../auth/models/actor.js";
import type { ImageInput } from "./image-input.js";

export type ImageService = {
  // Replaces the item's image with an uploaded file or an image URL; a refetch keeps it.
  setImage(actor: Actor, itemId: string, input: ImageInput): Promise<ItemRecord>;
  // The item stays without image, even after a refetch.
  removeImage(actor: Actor, itemId: string): ItemRecord;
  // One size of a stored image; trashed items' images too (restore shows them right away).
  read(assetId: string, size: ImageSize): Promise<Uint8Array<ArrayBuffer>>;
};
