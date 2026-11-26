import type { ImportDetailView, ImportEntryPageView, ImportView } from "@hako/core/imports";
import type { ImportEntryRecord } from "@hako/db";
import {
  CsvProfile,
  type ImportDetail,
  type ImportEntry,
  type ImportEntryPage,
  ImportOptions,
  type ImportSummary,
} from "@hako/schemas";

export function toImportSummary(view: ImportView): ImportSummary {
  const { record } = view;
  const summary: ImportSummary = {
    id: record.id,
    filename: record.filename,
    format: record.format,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
  };
  const profile = CsvProfile.safeParse(record.csvProfile);
  if (profile.success) summary.csvProfile = profile.data;
  if (record.preview) summary.counts = record.preview.counts;
  if (view.results) summary.results = view.results;
  if (view.progress) summary.progress = view.progress;
  if (view.fetch) summary.fetch = view.fetch;
  if (view.readStartedAt) summary.readStartedAt = view.readStartedAt.toISOString();
  if (view.readFinishedAt) summary.readFinishedAt = view.readFinishedAt.toISOString();
  if (record.errorCode) summary.errorCode = record.errorCode;
  if (record.startedAt) summary.startedAt = record.startedAt.toISOString();
  if (record.finishedAt) summary.finishedAt = record.finishedAt.toISOString();
  return summary;
}

export function toImportEntry(entry: ImportEntryRecord): ImportEntry {
  const body: ImportEntry = {
    id: entry.id,
    position: entry.position,
    url: entry.url,
    folders: entry.folders,
    tags: entry.tags,
    outcome: entry.outcome,
  };
  if (entry.title) body.title = entry.title;
  if (entry.addedAt) body.addedAt = entry.addedAt.toISOString();
  if (entry.status) body.status = entry.status;
  if (entry.itemId) body.itemId = entry.itemId;
  if (entry.errorCode) body.errorCode = entry.errorCode;
  return body;
}

export function toImportDetail(view: ImportDetailView): ImportDetail {
  const detail: ImportDetail = {
    ...toImportSummary(view),
    folders: view.folders,
    topTags: view.record.preview?.topTags ?? [],
    dropped: view.record.preview?.dropped ?? { favorites: 0, highlights: 0, private: 0 },
    sample: view.sample.map(toImportEntry),
  };
  const options = ImportOptions.safeParse(view.record.options);
  if (view.record.options && options.success) detail.options = options.data;
  return detail;
}

export function toImportEntryPage(page: ImportEntryPageView): ImportEntryPage {
  const body: ImportEntryPage = { entries: page.entries.map(toImportEntry) };
  if (page.nextCursor) body.nextCursor = page.nextCursor;
  return body;
}
