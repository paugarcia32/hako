-- Column names follow one convention (see docs/decisions.md, 2026-11-27): `_count` for counts,
-- `is_` for booleans, `<thing>_id` for references, `created_by` for whoever created a row.
-- SQLite rewrites the indexes, triggers and checks that use a renamed column.
ALTER TABLE `operations` RENAME COLUMN `undo_of` TO `undoes_operation_id`;--> statement-breakpoint
DROP INDEX `operations_undo_of_idx`;--> statement-breakpoint
CREATE INDEX `operations_undoes_operation_idx` ON `operations` (`undoes_operation_id`);--> statement-breakpoint
ALTER TABLE `items` RENAME COLUMN `source` TO `created_by`;--> statement-breakpoint
ALTER TABLE `items` RENAME COLUMN `lang` TO `language`;--> statement-breakpoint
ALTER TABLE `assets` RENAME COLUMN `mime` TO `mime_type`;--> statement-breakpoint
ALTER TABLE `assets` RENAME COLUMN `pages` TO `page_count`;--> statement-breakpoint
ALTER TABLE `chunks` RENAME COLUMN `ord` TO `position`;--> statement-breakpoint
ALTER TABLE `item_transcripts` RENAME COLUMN `auto` TO `is_auto_generated`;--> statement-breakpoint
ALTER TABLE `activity_log` RENAME COLUMN `target_type` TO `target_kind`;--> statement-breakpoint
ALTER TABLE `imports` RENAME COLUMN `actor` TO `created_by`;--> statement-breakpoint
ALTER TABLE `exports` RENAME COLUMN `actor` TO `created_by`;--> statement-breakpoint
ALTER TABLE `exports` RENAME COLUMN `items` TO `item_count`;--> statement-breakpoint
ALTER TABLE `exports` RENAME COLUMN `files` TO `file_count`;
