CREATE TABLE `items_fts_rows` (
	`id` integer PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_fts_rows_item_unique` ON `items_fts_rows` (`item_id`);--> statement-breakpoint
DROP INDEX `item_tags_tag_idx`;--> statement-breakpoint
CREATE INDEX `item_tags_tag_item_idx` ON `item_tags` (`tag_id`,`item_id`,`created_at`);--> statement-breakpoint
DROP INDEX `items_project_idx`;--> statement-breakpoint
CREATE INDEX `items_project_created_idx` ON `items` (`project_id`,`created_at`,`id`);--> statement-breakpoint
DROP INDEX `items_deleted_at_idx`;--> statement-breakpoint
CREATE INDEX `items_trashed_idx` ON `items` (`deleted_at`) WHERE "items"."deleted_at" IS NOT NULL;--> statement-breakpoint
DROP INDEX `jobs_batch_idx`;--> statement-breakpoint
CREATE INDEX `jobs_batch_idx` ON `jobs` (`batch_id`,`status`) WHERE "jobs"."batch_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX `items_title_idx` ON `items` (lower("title"),`id`);--> statement-breakpoint
CREATE INDEX `feed_entries_feed_published_idx` ON `feed_entries` (`feed_id`,`published_at`,`id`);--> statement-breakpoint
CREATE INDEX `assets_sha256_idx` ON `assets` (`sha256`);--> statement-breakpoint
CREATE INDEX `jobs_finished_order_idx` ON `jobs` (coalesce("finished_at", "updated_at"),`created_at`,`id`);--> statement-breakpoint
-- items_fts has no index on item_id, so its triggers scanned the whole FTS index to find an
-- item's row (39 ms per update with 100k items). Each item now gets a stable FTS rowid in
-- items_fts_rows, and the triggers reach its row by rowid. Readers keep using item_id.
INSERT INTO `items_fts_rows`(`item_id`) SELECT `id` FROM `items` ORDER BY `created_at`, `id`;--> statement-breakpoint
DROP TRIGGER `items_fts_insert`;--> statement-breakpoint
DROP TRIGGER `items_fts_delete`;--> statement-breakpoint
DROP TRIGGER `items_fts_update`;--> statement-breakpoint
DROP TABLE `items_fts`;--> statement-breakpoint
CREATE VIRTUAL TABLE `items_fts` USING fts5(`item_id` UNINDEXED, `title`, `description`, `site_name`, `url`, tokenize='unicode61 remove_diacritics 2');--> statement-breakpoint
INSERT INTO `items_fts`(`rowid`, `item_id`, `title`, `description`, `site_name`, `url`) SELECT r.`id`, i.`id`, i.`title`, i.`description`, i.`site_name`, i.`url` FROM `items` AS i JOIN `items_fts_rows` AS r ON r.`item_id` = i.`id`;--> statement-breakpoint
CREATE TRIGGER `items_fts_insert` AFTER INSERT ON `items` BEGIN
	INSERT INTO `items_fts_rows`(`item_id`) VALUES (new.`id`);
	INSERT INTO `items_fts`(`rowid`, `item_id`, `title`, `description`, `site_name`, `url`) VALUES ((SELECT `id` FROM `items_fts_rows` WHERE `item_id` = new.`id`), new.`id`, new.`title`, new.`description`, new.`site_name`, new.`url`);
END;--> statement-breakpoint
CREATE TRIGGER `items_fts_delete` AFTER DELETE ON `items` BEGIN
	DELETE FROM `items_fts` WHERE `rowid` = (SELECT `id` FROM `items_fts_rows` WHERE `item_id` = old.`id`);
	DELETE FROM `items_fts_rows` WHERE `item_id` = old.`id`;
END;--> statement-breakpoint
CREATE TRIGGER `items_fts_update` AFTER UPDATE OF `title`, `description`, `site_name`, `url` ON `items`
WHEN old.`title` IS NOT new.`title` OR old.`description` IS NOT new.`description` OR old.`site_name` IS NOT new.`site_name` OR old.`url` IS NOT new.`url` BEGIN
	UPDATE `items_fts` SET `title` = new.`title`, `description` = new.`description`, `site_name` = new.`site_name`, `url` = new.`url` WHERE `rowid` = (SELECT `id` FROM `items_fts_rows` WHERE `item_id` = new.`id`);
END;
