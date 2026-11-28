import type { Actor } from "../../auth/models/actor.js";
import type { SavedItem } from "../../items/models/saved-item.js";
import type { FileContent } from "./file-content.js";
import type { SaveFileInput } from "./file-input.js";

export type FileService = {
  save(actor: Actor, input: SaveFileInput): Promise<SavedItem>;
  read(itemId: string): Promise<FileContent>;
};
