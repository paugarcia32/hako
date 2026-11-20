ALTER TABLE `jobs` ADD `target_kind` text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` ADD `target_id` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `progress_step` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `progress_done` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `progress_total` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `error_code` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `error_details` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `started_at` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `finished_at` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `dismissed_at` integer;--> statement-breakpoint
CREATE INDEX `jobs_target_idx` ON `jobs` (`target_kind`,`target_id`,`created_at`);--> statement-breakpoint
UPDATE `jobs` SET `target_kind` = 'item', `target_id` = json_extract(`payload`, '$.itemId') WHERE `type` IN ('fetch_item', 'index_item');--> statement-breakpoint
UPDATE `jobs` SET `target_kind` = 'feed', `target_id` = json_extract(`payload`, '$.feedId') WHERE `type` = 'refresh_feed';--> statement-breakpoint
UPDATE `jobs` SET `error_code` = CASE WHEN instr(`last_error`, ': ') > 1 AND substr(`last_error`, 1, instr(`last_error`, ': ') - 1) NOT GLOB '*[^a-z0-9_]*' AND substr(`last_error`, 1, instr(`last_error`, ': ') - 1) <> 'unexpected_error' THEN substr(`last_error`, 1, instr(`last_error`, ': ') - 1) ELSE 'unknown' END WHERE `last_error` IS NOT NULL;--> statement-breakpoint
UPDATE `jobs` SET `finished_at` = `updated_at` WHERE `status` IN ('done', 'failed');
