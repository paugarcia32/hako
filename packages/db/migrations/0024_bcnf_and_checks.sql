-- Existing rows are brought in line with the new checks before the tables are rebuilt.
-- A hand-written title is now only `title_source = 'user'`, no longer also in `edited_fields`.
UPDATE `items` SET `title_source` = 'user' WHERE EXISTS (SELECT 1 FROM json_each(`items`.`edited_fields`) WHERE `value` = 'title');--> statement-breakpoint
UPDATE `items` SET `edited_fields` = (SELECT json_group_array(`value`) FROM json_each(`items`.`edited_fields`) WHERE `value` <> 'title') WHERE instr(`edited_fields`, '"title"') > 0;--> statement-breakpoint
UPDATE `items` SET `archived_at` = NULL WHERE `status` <> 'archived';--> statement-breakpoint
UPDATE `items` SET `archived_at` = `updated_at` WHERE `status` = 'archived' AND `archived_at` IS NULL;--> statement-breakpoint
UPDATE `feed_entries` SET `outcome_at` = NULL WHERE `outcome` = 'none';--> statement-breakpoint
UPDATE `feed_entries` SET `outcome_at` = `last_seen_at` WHERE `outcome` <> 'none' AND `outcome_at` IS NULL;--> statement-breakpoint
CREATE TABLE `__new_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text,
	`kind` text NOT NULL,
	`source` text NOT NULL,
	`origin_url` text,
	`mime` text NOT NULL,
	`width` integer,
	`height` integer,
	`bytes` integer NOT NULL,
	`sha256` text NOT NULL,
	`created_at` integer NOT NULL,
	`released_at` integer,
	`file_kind` text,
	`pages` integer,
	`index_version` integer,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "assets_kind_check" CHECK("__new_assets"."kind" IN ('image', 'file')),
	CONSTRAINT "assets_source_check" CHECK("__new_assets"."source" IN ('fetched', 'user')),
	CONSTRAINT "assets_file_kind_check" CHECK("__new_assets"."file_kind" IN ('pdf', 'png', 'jpeg', 'webp', 'gif', 'md', 'txt')),
	CONSTRAINT "assets_file_check" CHECK(("__new_assets"."kind" = 'file') = ("__new_assets"."file_kind" IS NOT NULL)),
	CONSTRAINT "assets_image_size_check" CHECK(("__new_assets"."kind" = 'image') = ("__new_assets"."width" IS NOT NULL AND "__new_assets"."height" IS NOT NULL))
);
--> statement-breakpoint
INSERT INTO `__new_assets`("id", "item_id", "kind", "source", "origin_url", "mime", "width", "height", "bytes", "sha256", "created_at", "released_at", "file_kind", "pages", "index_version") SELECT "id", "item_id", "kind", "source", "origin_url", "mime", CASE WHEN "kind" = 'image' THEN "width" END, CASE WHEN "kind" = 'image' THEN "height" END, "bytes", "sha256", "created_at", "released_at", "file_kind", "pages", "index_version" FROM `assets`;--> statement-breakpoint
DROP TABLE `assets`;--> statement-breakpoint
ALTER TABLE `__new_assets` RENAME TO `assets`;--> statement-breakpoint
CREATE INDEX `assets_item_idx` ON `assets` (`item_id`);--> statement-breakpoint
CREATE INDEX `assets_released_idx` ON `assets` (`released_at`);--> statement-breakpoint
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
	CONSTRAINT "feeds_destination_check" CHECK("__new_feeds"."destination" IN ('feeds', 'inbox', 'project'))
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
	`actor` text NOT NULL,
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
	CONSTRAINT "imports_format_check" CHECK("__new_imports"."format" IN ('netscape', 'csv', 'pinboard', 'urls'))
);
--> statement-breakpoint
INSERT INTO `__new_imports`("id", "status", "format", "csv_profile", "filename", "bytes", "actor", "options", "preview", "operation_id", "error_code", "created_at", "updated_at", "started_at", "finished_at") SELECT "id", "status", "format", "csv_profile", "filename", "bytes", "actor", "options", "preview", "operation_id", "error_code", "created_at", "updated_at", "started_at", "finished_at" FROM `imports`;--> statement-breakpoint
DROP TABLE `imports`;--> statement-breakpoint
ALTER TABLE `__new_imports` RENAME TO `imports`;--> statement-breakpoint
CREATE INDEX `imports_created_idx` ON `imports` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `imports_operation_idx` ON `imports` (`operation_id`);--> statement-breakpoint
CREATE TABLE `__new_deletions` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`operation_id` text NOT NULL,
	`project_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`operation_id`) REFERENCES `operations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "deletions_kind_check" CHECK("__new_deletions"."kind" IN ('items', 'project')),
	CONSTRAINT "deletions_project_kind_check" CHECK("__new_deletions"."project_id" IS NULL OR "__new_deletions"."kind" = 'project')
);
--> statement-breakpoint
INSERT INTO `__new_deletions`("id", "kind", "operation_id", "project_id", "created_at") SELECT "id", "kind", "operation_id", "project_id", "created_at" FROM `deletions`;--> statement-breakpoint
DROP TABLE `deletions`;--> statement-breakpoint
ALTER TABLE `__new_deletions` RENAME TO `deletions`;--> statement-breakpoint
CREATE INDEX `deletions_created_idx` ON `deletions` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `deletions_operation_idx` ON `deletions` (`operation_id`);--> statement-breakpoint
CREATE INDEX `deletions_project_idx` ON `deletions` (`project_id`);--> statement-breakpoint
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
	`author` text,
	`published_at` integer,
	`favicon_url` text,
	`image_url` text,
	`image_asset_id` text,
	`file_asset_id` text,
	`lang` text,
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
	CONSTRAINT "items_trashed_check" CHECK(("__new_items"."deleted_at" IS NULL) = ("__new_items"."deletion_id" IS NULL))
);
--> statement-breakpoint
INSERT INTO `__new_items`("id", "url", "url_normalized", "title", "title_source", "edited_fields", "type", "status", "project_id", "source", "source_feed_id", "description", "site_name", "author", "published_at", "favicon_url", "image_url", "image_asset_id", "file_asset_id", "lang", "duration_seconds", "fetch_status", "fetch_error", "fetched_via", "fetch_tried", "fetched_at", "created_at", "updated_at", "read_at", "archived_at", "deleted_at", "deletion_id") SELECT "id", "url", "url_normalized", "title", "title_source", "edited_fields", "type", "status", "project_id", "source", "source_feed_id", "description", "site_name", "author", "published_at", "favicon_url", "image_url", "image_asset_id", "file_asset_id", "lang", "duration_seconds", "fetch_status", "fetch_error", "fetched_via", "fetch_tried", "fetched_at", "created_at", "updated_at", "read_at", "archived_at", "deleted_at", "deletion_id" FROM `items`;--> statement-breakpoint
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
CREATE INDEX `operations_undo_of_idx` ON `operations` (`undo_of`);--> statement-breakpoint
CREATE TABLE `__new_projects` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`color` text DEFAULT 'neutral' NOT NULL,
	`icon` text DEFAULT 'dot' NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`deletion_id` text,
	FOREIGN KEY (`deletion_id`) REFERENCES `deletions`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "projects_trashed_check" CHECK(("__new_projects"."deleted_at" IS NULL) = ("__new_projects"."deletion_id" IS NULL))
);
--> statement-breakpoint
INSERT INTO `__new_projects`("id", "name", "description", "color", "icon", "position", "created_at", "updated_at", "deleted_at", "deletion_id") SELECT "id", "name", "description", "color", "icon", "position", "created_at", "updated_at", "deleted_at", "deletion_id" FROM `projects`;--> statement-breakpoint
DROP TABLE `projects`;--> statement-breakpoint
ALTER TABLE `__new_projects` RENAME TO `projects`;--> statement-breakpoint
CREATE UNIQUE INDEX `projects_name_unique` ON `projects` (lower("name")) WHERE "projects"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `projects_position_idx` ON `projects` (`position`);--> statement-breakpoint
CREATE INDEX `projects_deletion_idx` ON `projects` (`deletion_id`);--> statement-breakpoint
CREATE TABLE `__new_tag_duplicate_dismissals` (
	`tag_a_id` text NOT NULL,
	`tag_b_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`tag_a_id`, `tag_b_id`),
	FOREIGN KEY (`tag_a_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_b_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "tag_duplicate_dismissals_order_check" CHECK("__new_tag_duplicate_dismissals"."tag_a_id" < "__new_tag_duplicate_dismissals"."tag_b_id")
);
--> statement-breakpoint
INSERT INTO `__new_tag_duplicate_dismissals`("tag_a_id", "tag_b_id", "created_at") SELECT "tag_a_id", "tag_b_id", "created_at" FROM `tag_duplicate_dismissals`;--> statement-breakpoint
DROP TABLE `tag_duplicate_dismissals`;--> statement-breakpoint
ALTER TABLE `__new_tag_duplicate_dismissals` RENAME TO `tag_duplicate_dismissals`;--> statement-breakpoint
CREATE INDEX `tag_duplicate_dismissals_tag_b_idx` ON `tag_duplicate_dismissals` (`tag_b_id`);--> statement-breakpoint
CREATE TABLE `__new_exports` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`format` text NOT NULL,
	`scope` text NOT NULL,
	`filename` text NOT NULL,
	`actor` text NOT NULL,
	`bytes` integer,
	`items` integer,
	`files` integer,
	`error_code` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`started_at` integer,
	`finished_at` integer,
	`expires_at` integer,
	CONSTRAINT "exports_status_check" CHECK("__new_exports"."status" IN ('queued', 'running', 'done', 'failed', 'cancelled', 'expired')),
	CONSTRAINT "exports_format_check" CHECK("__new_exports"."format" IN ('html', 'csv', 'hako'))
);
--> statement-breakpoint
INSERT INTO `__new_exports`("id", "status", "format", "scope", "filename", "actor", "bytes", "items", "files", "error_code", "created_at", "updated_at", "started_at", "finished_at", "expires_at") SELECT "id", "status", "format", "scope", "filename", "actor", "bytes", "items", "files", "error_code", "created_at", "updated_at", "started_at", "finished_at", "expires_at" FROM `exports`;--> statement-breakpoint
DROP TABLE `exports`;--> statement-breakpoint
ALTER TABLE `__new_exports` RENAME TO `exports`;--> statement-breakpoint
CREATE INDEX `exports_created_idx` ON `exports` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `exports_status_expires_idx` ON `exports` (`status`,`expires_at`);--> statement-breakpoint
CREATE TABLE `__new_feed_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`feed_id` text NOT NULL,
	`guid` text NOT NULL,
	`url` text,
	`url_normalized` text,
	`title` text NOT NULL,
	`author` text,
	`summary_md` text,
	`image_url` text,
	`published_at` integer NOT NULL,
	`fetched_at` integer NOT NULL,
	`read_at` integer,
	`outcome` text DEFAULT 'none' NOT NULL,
	`outcome_at` integer,
	`item_id` text,
	`last_seen_at` integer NOT NULL,
	FOREIGN KEY (`feed_id`) REFERENCES `feeds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "feed_entries_outcome_check" CHECK("__new_feed_entries"."outcome" IN ('none', 'saved', 'dismissed')),
	CONSTRAINT "feed_entries_outcome_at_check" CHECK(("__new_feed_entries"."outcome" = 'none') = ("__new_feed_entries"."outcome_at" IS NULL))
);
--> statement-breakpoint
INSERT INTO `__new_feed_entries`("id", "feed_id", "guid", "url", "url_normalized", "title", "author", "summary_md", "image_url", "published_at", "fetched_at", "read_at", "outcome", "outcome_at", "item_id", "last_seen_at") SELECT "id", "feed_id", "guid", "url", "url_normalized", "title", "author", "summary_md", "image_url", "published_at", "fetched_at", "read_at", "outcome", "outcome_at", "item_id", "last_seen_at" FROM `feed_entries`;--> statement-breakpoint
DROP TABLE `feed_entries`;--> statement-breakpoint
ALTER TABLE `__new_feed_entries` RENAME TO `feed_entries`;--> statement-breakpoint
CREATE UNIQUE INDEX `feed_entries_feed_guid_unique` ON `feed_entries` (`feed_id`,`guid`);--> statement-breakpoint
CREATE INDEX `feed_entries_feed_outcome_read_idx` ON `feed_entries` (`feed_id`,`outcome`,`read_at`);--> statement-breakpoint
CREATE INDEX `feed_entries_published_idx` ON `feed_entries` (`published_at`,`id`);--> statement-breakpoint
CREATE INDEX `feed_entries_item_idx` ON `feed_entries` (`item_id`);--> statement-breakpoint
CREATE TABLE `__new_import_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`import_id` text NOT NULL,
	`position` integer NOT NULL,
	`url` text NOT NULL,
	`url_normalized` text,
	`title` text,
	`note` text,
	`description` text,
	`image_url` text,
	`tags` text NOT NULL,
	`folders` text NOT NULL,
	`added_at` integer,
	`status` text,
	`match` text,
	`outcome` text NOT NULL,
	`item_id` text,
	`error_code` text,
	FOREIGN KEY (`import_id`) REFERENCES `imports`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "import_entries_status_check" CHECK("__new_import_entries"."status" IN ('inbox', 'read', 'archived')),
	CONSTRAINT "import_entries_match_check" CHECK("__new_import_entries"."match" IN ('new', 'existing', 'trashed')),
	CONSTRAINT "import_entries_outcome_check" CHECK("__new_import_entries"."outcome" IN ('pending', 'created', 'merged', 'skipped', 'restored', 'invalid', 'failed'))
);
--> statement-breakpoint
INSERT INTO `__new_import_entries`("id", "import_id", "position", "url", "url_normalized", "title", "note", "description", "image_url", "tags", "folders", "added_at", "status", "match", "outcome", "item_id", "error_code") SELECT "id", "import_id", "position", "url", "url_normalized", "title", "note", "description", "image_url", "tags", "folders", "added_at", "status", "match", "outcome", "item_id", "error_code" FROM `import_entries`;--> statement-breakpoint
DROP TABLE `import_entries`;--> statement-breakpoint
ALTER TABLE `__new_import_entries` RENAME TO `import_entries`;--> statement-breakpoint
CREATE UNIQUE INDEX `import_entries_position_unique` ON `import_entries` (`import_id`,`position`);--> statement-breakpoint
CREATE INDEX `import_entries_outcome_idx` ON `import_entries` (`import_id`,`outcome`,`position`);--> statement-breakpoint
CREATE TABLE `__new_file_text` (
	`asset_id` text NOT NULL,
	`page` integer NOT NULL,
	`source` text NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`asset_id`, `page`),
	FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "file_text_source_check" CHECK("__new_file_text"."source" IN ('text_layer', 'ocr'))
);
--> statement-breakpoint
INSERT INTO `__new_file_text`("asset_id", "page", "source", "text") SELECT "asset_id", "page", "source", "text" FROM `file_text`;--> statement-breakpoint
DROP TABLE `file_text`;--> statement-breakpoint
ALTER TABLE `__new_file_text` RENAME TO `file_text`;--> statement-breakpoint
CREATE TABLE `__new_tags` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`description` text,
	`created_by` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "tags_status_check" CHECK("__new_tags"."status" IN ('confirmed', 'suggested'))
);
--> statement-breakpoint
INSERT INTO `__new_tags`("id", "name", "name_key", "description", "created_by", "status", "created_at", "updated_at") SELECT "id", "name", "name_key", "description", "created_by", "status", "created_at", "updated_at" FROM `tags`;--> statement-breakpoint
DROP TABLE `tags`;--> statement-breakpoint
ALTER TABLE `__new_tags` RENAME TO `tags`;--> statement-breakpoint
CREATE UNIQUE INDEX `tags_name_key_unique` ON `tags` (`name_key`);--> statement-breakpoint
CREATE TABLE `__new_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`payload` text NOT NULL,
	`dedupe_key` text,
	`status` text NOT NULL,
	`target_kind` text DEFAULT 'none' NOT NULL,
	`target_id` text,
	`batch_id` text,
	`priority` integer DEFAULT 0 NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`max_attempts` integer NOT NULL,
	`run_at` integer NOT NULL,
	`locked_at` integer,
	`progress_step` text,
	`progress_done` integer,
	`progress_total` integer,
	`error_code` text,
	`error_details` text,
	`last_error` text,
	`started_at` integer,
	`finished_at` integer,
	`dismissed_at` integer,
	`cancel_requested_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "jobs_status_check" CHECK("__new_jobs"."status" IN ('queued', 'running', 'done', 'failed', 'cancelled')),
	CONSTRAINT "jobs_target_kind_check" CHECK("__new_jobs"."target_kind" IN ('item', 'feed', 'import', 'export', 'none'))
);
--> statement-breakpoint
INSERT INTO `__new_jobs`("id", "type", "payload", "dedupe_key", "status", "target_kind", "target_id", "batch_id", "priority", "attempts", "max_attempts", "run_at", "locked_at", "progress_step", "progress_done", "progress_total", "error_code", "error_details", "last_error", "started_at", "finished_at", "dismissed_at", "cancel_requested_at", "created_at", "updated_at") SELECT "id", "type", "payload", "dedupe_key", "status", "target_kind", "target_id", "batch_id", "priority", "attempts", "max_attempts", "run_at", "locked_at", "progress_step", "progress_done", "progress_total", "error_code", "error_details", "last_error", "started_at", "finished_at", "dismissed_at", "cancel_requested_at", "created_at", "updated_at" FROM `jobs`;--> statement-breakpoint
DROP TABLE `jobs`;--> statement-breakpoint
ALTER TABLE `__new_jobs` RENAME TO `jobs`;--> statement-breakpoint
CREATE INDEX `jobs_claim_idx` ON `jobs` (`status`,"priority" desc,`run_at`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `jobs_batch_idx` ON `jobs` (`batch_id`,`status`);--> statement-breakpoint
CREATE INDEX `jobs_target_idx` ON `jobs` (`target_kind`,`target_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `jobs_active_dedupe_key_unique` ON `jobs` (`dedupe_key`) WHERE "jobs"."status" in ('queued', 'running');--> statement-breakpoint
CREATE TABLE `__new_smart_views` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`query` text NOT NULL,
	`icon` text DEFAULT 'filter' NOT NULL,
	`color` text DEFAULT 'neutral' NOT NULL,
	`layout` text DEFAULT 'list' NOT NULL,
	`sort` text DEFAULT 'newest' NOT NULL,
	`group_by` text DEFAULT 'none' NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "smart_views_layout_check" CHECK("__new_smart_views"."layout" IN ('list', 'board')),
	CONSTRAINT "smart_views_sort_check" CHECK("__new_smart_views"."sort" IN ('newest', 'oldest', 'title', 'relevance')),
	CONSTRAINT "smart_views_group_by_check" CHECK("__new_smart_views"."group_by" IN ('none', 'project', 'status', 'type'))
);
--> statement-breakpoint
INSERT INTO `__new_smart_views`("id", "name", "query", "icon", "color", "layout", "sort", "group_by", "position", "created_at", "updated_at") SELECT "id", "name", "query", "icon", "color", "layout", "sort", "group_by", "position", "created_at", "updated_at" FROM `smart_views`;--> statement-breakpoint
DROP TABLE `smart_views`;--> statement-breakpoint
ALTER TABLE `__new_smart_views` RENAME TO `smart_views`;--> statement-breakpoint
CREATE UNIQUE INDEX `smart_views_name_unique` ON `smart_views` (lower("name"));--> statement-breakpoint
CREATE INDEX `smart_views_position_idx` ON `smart_views` (`position`);--> statement-breakpoint
ALTER TABLE `activity_log` DROP COLUMN `actor`;