CREATE TABLE `user_settings` (
	`user_id` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `key`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
DROP INDEX `exports_created_idx`;--> statement-breakpoint
ALTER TABLE `exports` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `exports_user_created_idx` ON `exports` (`user_id`,`created_at`,`id`);--> statement-breakpoint
DROP INDEX `feeds_url_unique`;--> statement-breakpoint
ALTER TABLE `feeds` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX `feeds_user_url_unique` ON `feeds` (`user_id`,`url`);--> statement-breakpoint
DROP INDEX `imports_created_idx`;--> statement-breakpoint
ALTER TABLE `imports` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `imports_user_created_idx` ON `imports` (`user_id`,`created_at`,`id`);--> statement-breakpoint
DROP INDEX `assets_sha256_idx`;--> statement-breakpoint
ALTER TABLE `assets` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `assets_user_sha256_idx` ON `assets` (`user_id`,`sha256`);--> statement-breakpoint
DROP INDEX `items_created_idx`;--> statement-breakpoint
DROP INDEX `items_status_created_idx`;--> statement-breakpoint
DROP INDEX `items_status_rank_created_idx`;--> statement-breakpoint
DROP INDEX `items_title_idx`;--> statement-breakpoint
DROP INDEX `items_fetch_status_idx`;--> statement-breakpoint
DROP INDEX `items_trashed_idx`;--> statement-breakpoint
DROP INDEX `items_url_normalized_unique`;--> statement-breakpoint
ALTER TABLE `items` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `items_user_created_idx` ON `items` (`user_id`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `items_user_status_created_idx` ON `items` (`user_id`,`status`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `items_user_status_rank_created_idx` ON `items` (`user_id`,(CASE "status" WHEN 'inbox' THEN 0 WHEN 'read' THEN 1 WHEN 'archived' THEN 2 ELSE 3 END),"created_at" desc,"id" desc);--> statement-breakpoint
CREATE INDEX `items_user_title_idx` ON `items` (`user_id`,lower("title"),`id`);--> statement-breakpoint
CREATE INDEX `items_user_fetch_status_idx` ON `items` (`user_id`,`fetch_status`);--> statement-breakpoint
CREATE INDEX `items_user_trashed_idx` ON `items` (`user_id`,`deleted_at`) WHERE "items"."deleted_at" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `items_user_url_normalized_unique` ON `items` (`user_id`,`url_normalized`) WHERE "items"."type" <> 'file';--> statement-breakpoint
DROP INDEX `operations_created_idx`;--> statement-breakpoint
DROP INDEX `operations_actor_idx`;--> statement-breakpoint
ALTER TABLE `operations` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `operations_user_created_idx` ON `operations` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `operations_user_actor_idx` ON `operations` (`user_id`,`actor`,`created_at`,`id`);--> statement-breakpoint
DROP INDEX `projects_name_unique`;--> statement-breakpoint
DROP INDEX `projects_position_idx`;--> statement-breakpoint
ALTER TABLE `projects` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX `projects_user_name_unique` ON `projects` (`user_id`,lower("name")) WHERE "projects"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `projects_user_position_idx` ON `projects` (`user_id`,`position`);--> statement-breakpoint
DROP INDEX `tags_name_key_unique`;--> statement-breakpoint
ALTER TABLE `tags` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX `tags_user_name_key_unique` ON `tags` (`user_id`,`name_key`);--> statement-breakpoint
DROP INDEX `jobs_finished_order_idx`;--> statement-breakpoint
ALTER TABLE `jobs` ADD `user_id` text REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `jobs_user_finished_order_idx` ON `jobs` (`user_id`,coalesce("finished_at", "updated_at"),`created_at`,`id`);--> statement-breakpoint
DROP INDEX `smart_views_name_unique`;--> statement-breakpoint
DROP INDEX `smart_views_position_idx`;--> statement-breakpoint
ALTER TABLE `smart_views` ADD `user_id` text DEFAULT '' NOT NULL REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX `smart_views_user_name_unique` ON `smart_views` (`user_id`,lower("name"));--> statement-breakpoint
CREATE INDEX `smart_views_user_position_idx` ON `smart_views` (`user_id`,`position`);
--> statement-breakpoint
UPDATE `exports` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `feeds` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `imports` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `assets` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `items` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `operations` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `projects` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `tags` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `smart_views` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1);--> statement-breakpoint
UPDATE `jobs` SET `user_id` = (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1) WHERE `type` NOT IN ('sweep_assets', 'cleanup_imports', 'cleanup_exports', 'purge_feed_entries');--> statement-breakpoint
DELETE FROM `jobs` WHERE `type` IN ('purge_trash', 'schedule_feed_refresh') AND `status` IN ('queued', 'running');--> statement-breakpoint
INSERT INTO `user_settings` (`user_id`, `key`, `value`, `updated_at`) SELECT (SELECT `id` FROM `user` ORDER BY `created_at`, `id` LIMIT 1), `key`, `value`, `updated_at` FROM `app_settings` WHERE EXISTS (SELECT 1 FROM `user`);
