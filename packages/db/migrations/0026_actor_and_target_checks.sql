-- Existing rows are brought in line with the new checks before the tables are rebuilt.
UPDATE `feeds` SET `destination_project_id` = NULL WHERE `destination` <> 'project';--> statement-breakpoint
CREATE TABLE `__new_exports` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`format` text NOT NULL,
	`scope` text NOT NULL,
	`filename` text NOT NULL,
	`created_by` text NOT NULL,
	`bytes` integer,
	`item_count` integer,
	`file_count` integer,
	`error_code` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`started_at` integer,
	`finished_at` integer,
	`expires_at` integer,
	CONSTRAINT "exports_status_check" CHECK("__new_exports"."status" IN ('queued', 'running', 'done', 'failed', 'cancelled', 'expired')),
	CONSTRAINT "exports_format_check" CHECK("__new_exports"."format" IN ('html', 'csv', 'hako')),
	CONSTRAINT "exports_created_by_check" CHECK("__new_exports"."created_by" IN ('user', 'system') OR "__new_exports"."created_by" GLOB 'apiKey:?*' OR "__new_exports"."created_by" GLOB 'feed:?*')
);
--> statement-breakpoint
INSERT INTO `__new_exports`("id", "status", "format", "scope", "filename", "created_by", "bytes", "item_count", "file_count", "error_code", "created_at", "updated_at", "started_at", "finished_at", "expires_at") SELECT "id", "status", "format", "scope", "filename", "created_by", "bytes", "item_count", "file_count", "error_code", "created_at", "updated_at", "started_at", "finished_at", "expires_at" FROM `exports`;--> statement-breakpoint
DROP TABLE `exports`;--> statement-breakpoint
ALTER TABLE `__new_exports` RENAME TO `exports`;--> statement-breakpoint
CREATE INDEX `exports_created_idx` ON `exports` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `exports_status_expires_idx` ON `exports` (`status`,`expires_at`);--> statement-breakpoint
CREATE TABLE `__new_feeds` (
	`id` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`site_url` text,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`custom_title` text,
	`description` text,
	`favicon_url` text,
	`destination` text DEFAULT 'feeds' NOT NULL,
	`destination_project_id` text,
	`etag` text,
	`last_modified` text,
	`last_fetched_at` integer,
	`last_success_at` integer,
	`next_fetch_at` integer NOT NULL,
	`consecutive_failures` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`destination_project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "feeds_kind_check" CHECK("__new_feeds"."kind" IN ('rss', 'atom', 'json', 'youtube')),
	CONSTRAINT "feeds_destination_check" CHECK("__new_feeds"."destination" IN ('feeds', 'inbox', 'project')),
	CONSTRAINT "feeds_destination_project_check" CHECK("__new_feeds"."destination_project_id" IS NULL OR "__new_feeds"."destination" = 'project'),
	CONSTRAINT "feeds_created_by_check" CHECK("__new_feeds"."created_by" IN ('user', 'system') OR "__new_feeds"."created_by" GLOB 'apiKey:?*' OR "__new_feeds"."created_by" GLOB 'feed:?*')
);
--> statement-breakpoint
INSERT INTO `__new_feeds`("id", "url", "site_url", "kind", "title", "custom_title", "description", "favicon_url", "destination", "destination_project_id", "etag", "last_modified", "last_fetched_at", "last_success_at", "next_fetch_at", "consecutive_failures", "last_error", "created_by", "created_at", "updated_at") SELECT "id", "url", "site_url", "kind", "title", "custom_title", "description", "favicon_url", "destination", "destination_project_id", "etag", "last_modified", "last_fetched_at", "last_success_at", "next_fetch_at", "consecutive_failures", "last_error", "created_by", "created_at", "updated_at" FROM `feeds`;--> statement-breakpoint
DROP TABLE `feeds`;--> statement-breakpoint
ALTER TABLE `__new_feeds` RENAME TO `feeds`;--> statement-breakpoint
CREATE UNIQUE INDEX `feeds_url_unique` ON `feeds` (`url`);--> statement-breakpoint
CREATE INDEX `feeds_next_fetch_idx` ON `feeds` (`next_fetch_at`);--> statement-breakpoint
CREATE INDEX `feeds_destination_project_idx` ON `feeds` (`destination_project_id`);--> statement-breakpoint
CREATE TABLE `__new_imports` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`format` text NOT NULL,
	`csv_profile` text,
	`filename` text NOT NULL,
	`bytes` integer NOT NULL,
	`created_by` text NOT NULL,
	`options` text,
	`preview` text,
	`operation_id` text,
	`error_code` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`started_at` integer,
	`finished_at` integer,
	FOREIGN KEY (`operation_id`) REFERENCES `operations`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "imports_status_check" CHECK("__new_imports"."status" IN ('reading', 'ready', 'running', 'done', 'failed', 'cancelled')),
	CONSTRAINT "imports_format_check" CHECK("__new_imports"."format" IN ('netscape', 'csv', 'pinboard', 'urls')),
	CONSTRAINT "imports_created_by_check" CHECK("__new_imports"."created_by" IN ('user', 'system') OR "__new_imports"."created_by" GLOB 'apiKey:?*' OR "__new_imports"."created_by" GLOB 'feed:?*')
);
--> statement-breakpoint
INSERT INTO `__new_imports`("id", "status", "format", "csv_profile", "filename", "bytes", "created_by", "options", "preview", "operation_id", "error_code", "created_at", "updated_at", "started_at", "finished_at") SELECT "id", "status", "format", "csv_profile", "filename", "bytes", "created_by", "options", "preview", "operation_id", "error_code", "created_at", "updated_at", "started_at", "finished_at" FROM `imports`;--> statement-breakpoint
DROP TABLE `imports`;--> statement-breakpoint
ALTER TABLE `__new_imports` RENAME TO `imports`;--> statement-breakpoint
CREATE INDEX `imports_created_idx` ON `imports` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `imports_operation_idx` ON `imports` (`operation_id`);--> statement-breakpoint
CREATE TABLE `__new_activity_log` (
	`id` text PRIMARY KEY NOT NULL,
	`action` text NOT NULL,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`data` text NOT NULL,
	`operation_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`operation_id`) REFERENCES `operations`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "activity_log_target_kind_check" CHECK("__new_activity_log"."target_kind" IN ('item', 'project', 'tag', 'smart_view', 'trash', 'settings', 'feed', 'feed_entry', 'job', 'import', 'export'))
);
--> statement-breakpoint
INSERT INTO `__new_activity_log`("id", "action", "target_kind", "target_id", "data", "operation_id", "created_at") SELECT "id", "action", "target_kind", "target_id", "data", "operation_id", "created_at" FROM `activity_log`;--> statement-breakpoint
DROP TABLE `activity_log`;--> statement-breakpoint
ALTER TABLE `__new_activity_log` RENAME TO `activity_log`;--> statement-breakpoint
CREATE INDEX `activity_log_operation_idx` ON `activity_log` (`operation_id`);--> statement-breakpoint
CREATE INDEX `activity_log_target_idx` ON `activity_log` (`target_kind`,`target_id`);--> statement-breakpoint
CREATE INDEX `activity_log_created_idx` ON `activity_log` (`created_at`);--> statement-breakpoint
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
	`created_by` text NOT NULL,
	`source_feed_id` text,
	`description` text,
	`site_name` text,
	`author` text,
	`published_at` integer,
	`favicon_url` text,
	`image_url` text,
	`image_asset_id` text,
	`file_asset_id` text,
	`language` text,
	`duration_seconds` integer,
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
	CONSTRAINT "items_file_has_no_url" CHECK(("__new_items"."type" = 'file') = ("__new_items"."url" IS NULL)),
	CONSTRAINT "items_title_source_check" CHECK("__new_items"."title_source" IN ('default', 'extracted', 'user')),
	CONSTRAINT "items_type_check" CHECK("__new_items"."type" IN ('link', 'article', 'video', 'post', 'file')),
	CONSTRAINT "items_status_check" CHECK("__new_items"."status" IN ('inbox', 'read', 'archived')),
	CONSTRAINT "items_fetch_status_check" CHECK("__new_items"."fetch_status" IN ('pending', 'ok', 'failed', 'skipped', 'limited')),
	CONSTRAINT "items_edited_fields_check" CHECK(json_type("__new_items"."edited_fields") = 'array' AND instr("__new_items"."edited_fields", '"title"') = 0),
	CONSTRAINT "items_archived_check" CHECK(("__new_items"."status" = 'archived') = ("__new_items"."archived_at" IS NOT NULL)),
	CONSTRAINT "items_trashed_check" CHECK(("__new_items"."deleted_at" IS NULL) = ("__new_items"."deletion_id" IS NULL)),
	CONSTRAINT "items_created_by_check" CHECK("__new_items"."created_by" IN ('user', 'system') OR "__new_items"."created_by" GLOB 'apiKey:?*' OR "__new_items"."created_by" GLOB 'feed:?*')
);
--> statement-breakpoint
INSERT INTO `__new_items`("id", "url", "url_normalized", "title", "title_source", "edited_fields", "type", "status", "project_id", "created_by", "source_feed_id", "description", "site_name", "author", "published_at", "favicon_url", "image_url", "image_asset_id", "file_asset_id", "language", "duration_seconds", "fetch_status", "fetch_error", "fetched_via", "fetch_tried", "fetched_at", "created_at", "updated_at", "read_at", "archived_at", "deleted_at", "deletion_id") SELECT "id", "url", "url_normalized", "title", "title_source", "edited_fields", "type", "status", "project_id", "created_by", "source_feed_id", "description", "site_name", "author", "published_at", "favicon_url", "image_url", "image_asset_id", "file_asset_id", "language", "duration_seconds", "fetch_status", "fetch_error", "fetched_via", "fetch_tried", "fetched_at", "created_at", "updated_at", "read_at", "archived_at", "deleted_at", "deletion_id" FROM `items`;--> statement-breakpoint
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
CREATE INDEX `items_image_asset_idx` ON `items` (`image_asset_id`);--> statement-breakpoint
CREATE INDEX `items_file_asset_idx` ON `items` (`file_asset_id`);--> statement-breakpoint
CREATE INDEX `items_status_created_idx` ON `items` (`status`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `items_project_idx` ON `items` (`project_id`);--> statement-breakpoint
CREATE INDEX `items_fetch_status_idx` ON `items` (`fetch_status`);--> statement-breakpoint
CREATE INDEX `items_deleted_at_idx` ON `items` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `items_deletion_idx` ON `items` (`deletion_id`);--> statement-breakpoint
CREATE INDEX `items_source_feed_idx` ON `items` (`source_feed_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `items_url_normalized_unique` ON `items` (`url_normalized`) WHERE "items"."type" <> 'file';--> statement-breakpoint
CREATE TABLE `__new_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`author` text NOT NULL,
	`author_name` text,
	`body_md` text NOT NULL,
	`index_version` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "notes_author_check" CHECK("__new_notes"."author" IN ('user', 'system') OR "__new_notes"."author" GLOB 'apiKey:?*' OR "__new_notes"."author" GLOB 'feed:?*')
);
--> statement-breakpoint
INSERT INTO `__new_notes`("id", "item_id", "author", "author_name", "body_md", "index_version", "created_at", "updated_at") SELECT "id", "item_id", "author", "author_name", "body_md", "index_version", "created_at", "updated_at" FROM `notes`;--> statement-breakpoint
DROP TABLE `notes`;--> statement-breakpoint
ALTER TABLE `__new_notes` RENAME TO `notes`;--> statement-breakpoint
CREATE INDEX `notes_item_idx` ON `notes` (`item_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `notes_user_note_unique` ON `notes` (`item_id`) WHERE "notes"."author" = 'user';--> statement-breakpoint
CREATE TABLE `__new_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`actor_name` text,
	`label` text NOT NULL,
	`undoes_operation_id` text,
	`undone_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`undoes_operation_id`) REFERENCES `operations`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "operations_actor_check" CHECK("__new_operations"."actor" IN ('user', 'system') OR "__new_operations"."actor" GLOB 'apiKey:?*' OR "__new_operations"."actor" GLOB 'feed:?*')
);
--> statement-breakpoint
INSERT INTO `__new_operations`("id", "actor", "actor_name", "label", "undoes_operation_id", "undone_at", "created_at") SELECT "id", "actor", "actor_name", "label", "undoes_operation_id", "undone_at", "created_at" FROM `operations`;--> statement-breakpoint
DROP TABLE `operations`;--> statement-breakpoint
ALTER TABLE `__new_operations` RENAME TO `operations`;--> statement-breakpoint
CREATE INDEX `operations_created_idx` ON `operations` (`created_at`);--> statement-breakpoint
CREATE INDEX `operations_actor_idx` ON `operations` (`actor`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `operations_undoes_operation_idx` ON `operations` (`undoes_operation_id`);--> statement-breakpoint
CREATE TABLE `__new_tags` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`description` text,
	`created_by` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "tags_status_check" CHECK("__new_tags"."status" IN ('confirmed', 'suggested')),
	CONSTRAINT "tags_created_by_check" CHECK("__new_tags"."created_by" IN ('user', 'system') OR "__new_tags"."created_by" GLOB 'apiKey:?*' OR "__new_tags"."created_by" GLOB 'feed:?*')
);
--> statement-breakpoint
INSERT INTO `__new_tags`("id", "name", "name_key", "description", "created_by", "status", "created_at", "updated_at") SELECT "id", "name", "name_key", "description", "created_by", "status", "created_at", "updated_at" FROM `tags`;--> statement-breakpoint
DROP TABLE `tags`;--> statement-breakpoint
ALTER TABLE `__new_tags` RENAME TO `tags`;--> statement-breakpoint
CREATE UNIQUE INDEX `tags_name_key_unique` ON `tags` (`name_key`);