CREATE TABLE `deletions` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`actor` text NOT NULL,
	`operation_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`operation_id`) REFERENCES `operations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `deletions_created_idx` ON `deletions` (`created_at`,`id`);--> statement-breakpoint
CREATE TABLE `operations` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`label` text NOT NULL,
	`undo_of` text,
	`undone_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`undo_of`) REFERENCES `operations`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `operations_created_idx` ON `operations` (`created_at`);--> statement-breakpoint
CREATE TABLE `app_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `app_settings` (`key`, `value`, `updated_at`) VALUES ('trash.retentionDays', '30', CAST(unixepoch('subsec') * 1000 AS INTEGER));--> statement-breakpoint
INSERT INTO `operations` (`id`, `actor`, `label`, `created_at`) SELECT 'backfill:' || `id`, `actor`, `action`, `created_at` FROM `activity_log`;--> statement-breakpoint
CREATE TABLE `__new_activity_log` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`data` text NOT NULL,
	`operation_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`operation_id`) REFERENCES `operations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_activity_log` (`id`, `actor`, `action`, `target_type`, `target_id`, `data`, `operation_id`, `created_at`) SELECT `id`, `actor`, `action`, `target_type`, `target_id`, `data`, 'backfill:' || `id`, `created_at` FROM `activity_log` ORDER BY rowid;--> statement-breakpoint
DROP TABLE `activity_log`;--> statement-breakpoint
ALTER TABLE `__new_activity_log` RENAME TO `activity_log`;--> statement-breakpoint
CREATE INDEX `activity_log_target_idx` ON `activity_log` (`target_type`,`target_id`);--> statement-breakpoint
CREATE INDEX `activity_log_created_idx` ON `activity_log` (`created_at`);--> statement-breakpoint
CREATE INDEX `activity_log_operation_idx` ON `activity_log` (`operation_id`);--> statement-breakpoint
ALTER TABLE `items` ADD `deleted_at` integer;--> statement-breakpoint
ALTER TABLE `items` ADD `deletion_id` text REFERENCES deletions(id);--> statement-breakpoint
CREATE INDEX `items_deleted_at_idx` ON `items` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `items_deletion_idx` ON `items` (`deletion_id`);
