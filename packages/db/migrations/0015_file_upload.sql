CREATE TABLE `__new_items` (
	`id` text PRIMARY KEY NOT NULL,
	`url` text,
	`url_normalized` text,
	`title` text NOT NULL,
	`title_source` text DEFAULT 'default' NOT NULL,
	`edited_fields` text DEFAULT '[]' NOT NULL,
	`type` text NOT NULL,
	`status` text NOT NULL,
	`project_id` text,
	`source` text NOT NULL,
	`source_feed_id` text,
	`description` text,
	`site_name` text,
	`favicon_url` text,
	`image_url` text,
	`image_asset_id` text,
	`file_asset_id` text,
	`lang` text,
	`fetch_status` text DEFAULT 'pending' NOT NULL,
	`fetch_error` text,
	`fetched_via` text,
	`fetch_tried` text,
	`fetched_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`read_at` integer,
	`archived_at` integer,
	`deleted_at` integer,
	`deletion_id` text,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`source_feed_id`) REFERENCES `feeds`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`image_asset_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`file_asset_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`deletion_id`) REFERENCES `deletions`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "items_file_has_no_url" CHECK(("__new_items"."type" = 'file') = ("__new_items"."url" IS NULL))
);
--> statement-breakpoint
INSERT INTO `__new_items`("id", "url", "url_normalized", "title", "title_source", "edited_fields", "type", "status", "project_id", "source", "source_feed_id", "description", "site_name", "favicon_url", "image_url", "image_asset_id", "lang", "fetch_status", "fetch_error", "fetched_via", "fetch_tried", "fetched_at", "created_at", "updated_at", "read_at", "archived_at", "deleted_at", "deletion_id") SELECT "id", "url", "url_normalized", "title", "title_source", "edited_fields", "type", "status", "project_id", "source", "source_feed_id", "description", "site_name", "favicon_url", "image_url", "image_asset_id", "lang", "fetch_status", "fetch_error", "fetched_via", "fetch_tried", "fetched_at", "created_at", "updated_at", "read_at", "archived_at", "deleted_at", "deletion_id" FROM `items`;--> statement-breakpoint
DROP TABLE `items`;--> statement-breakpoint
ALTER TABLE `__new_items` RENAME TO `items`;--> statement-breakpoint
-- Dropping `items` drops its FTS triggers (see 0004_search); they are written again here.
CREATE TRIGGER `items_fts_insert` AFTER INSERT ON `items` BEGIN
	INSERT INTO `items_fts`(`item_id`, `title`, `description`, `site_name`, `url`) VALUES (new.`id`, new.`title`, new.`description`, new.`site_name`, new.`url`);
END;--> statement-breakpoint
CREATE TRIGGER `items_fts_delete` AFTER DELETE ON `items` BEGIN
	DELETE FROM `items_fts` WHERE `item_id` = old.`id`;
END;--> statement-breakpoint
CREATE TRIGGER `items_fts_update` AFTER UPDATE OF `title`, `description`, `site_name`, `url` ON `items` BEGIN
	DELETE FROM `items_fts` WHERE `item_id` = old.`id`;
	INSERT INTO `items_fts`(`item_id`, `title`, `description`, `site_name`, `url`) VALUES (new.`id`, new.`title`, new.`description`, new.`site_name`, new.`url`);
END;--> statement-breakpoint
CREATE INDEX `items_created_idx` ON `items` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `items_status_created_idx` ON `items` (`status`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `items_project_idx` ON `items` (`project_id`);--> statement-breakpoint
CREATE INDEX `items_fetch_status_idx` ON `items` (`fetch_status`);--> statement-breakpoint
CREATE INDEX `items_deleted_at_idx` ON `items` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `items_deletion_idx` ON `items` (`deletion_id`);--> statement-breakpoint
CREATE INDEX `items_source_feed_idx` ON `items` (`source_feed_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `items_url_normalized_unique` ON `items` (`url_normalized`) WHERE "items"."type" <> 'file';--> statement-breakpoint
ALTER TABLE `assets` ADD `file_kind` text;--> statement-breakpoint
ALTER TABLE `assets` ADD `pages` integer;--> statement-breakpoint
ALTER TABLE `chunks` ADD `page` integer;