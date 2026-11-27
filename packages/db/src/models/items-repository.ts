import type { EditableField } from "./editable-field.js";
import type { FetchStatus } from "./fetch-status.js";
import type { ItemCountQuery } from "./item-count-query.js";
import type { ItemFetchResult } from "./item-fetch-result.js";
import type { ItemFetchState } from "./item-fetch-state.js";
import type { ItemGroupBy } from "./item-group-by.js";
import type { ItemGroupCount } from "./item-group-count.js";
import type { ItemListPage } from "./item-list-page.js";
import type { ItemListQuery } from "./item-list-query.js";
import type { ItemRecord } from "./item-record.js";
import type { ItemRow } from "./item-row.js";
import type { ItemTitle } from "./item-title.js";
import type { TitleSource } from "./title-source.js";

export type ItemsRepository = {
  findById(id: string): ItemRecord | undefined;
  findTitles(ids: string[]): ItemTitle[];
  findByIds(ids: string[]): ItemRecord[];
  findByNormalizedUrl(urlNormalized: string): ItemRecord | undefined;
  // A live file item whose original has this content hash.
  findFileBySha256(sha256: string): ItemRecord | undefined;
  list(query: ItemListQuery): ItemListPage;
  count(query: ItemCountQuery): number;
  countGroups(query: ItemCountQuery, groupBy: Exclude<ItemGroupBy, "none">): ItemGroupCount[];
  listIdsByFetchStatus(status: FetchStatus): string[];
  insert(row: ItemRow): void;
  save(row: ItemRow): void;
  saveFetchResult(id: string, result: ItemFetchResult): void;
  setFetchStatus(id: string, status: FetchStatus, error?: string): void;
  setFetchState(id: string, state: ItemFetchState): void;
  setEditedFields(id: string, fields: EditableField[], titleSource?: TitleSource): void;
  // Points the item at another stored image (or none) and marks the previous one released.
  setImage(id: string, assetId: string | undefined, at: Date): void;
  // Turns a link into a file item: no URL, the file as its content.
  setFile(id: string, fileAssetId: string, at: Date): void;
  setTitle(id: string, title: string, titleSource: TitleSource, at: Date): void;
  // Live items with a fetched image URL but no stored image, whose image isn't edited.
  listImagesToStore(): { id: string; imageUrl: string }[];
  setTags(itemId: string, tagIds: string[], createdAt: Date): void;
  // Only items without a project: one moved elsewhere since keeps its new project.
  assignProject(ids: string[], projectId: string): void;
  listIdsInProject(projectId: string): string[];
  listLiveIdsInProject(projectId: string): string[];
  clearProject(ids: string[]): void;
  delete(id: string): void;
};
