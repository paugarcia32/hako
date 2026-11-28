import type { ItemRecord } from "@hako/db";
import type { ImageSize } from "@hako/extractors";
import type { Actor } from "../../auth/models/actor.js";
import type { ImageInput } from "./image-input.js";

export type ImageService = {
  setImage(actor: Actor, itemId: string, input: ImageInput): Promise<ItemRecord>;
  removeImage(actor: Actor, itemId: string): ItemRecord;
  read(assetId: string, size: ImageSize): Promise<Uint8Array<ArrayBuffer>>;
};
