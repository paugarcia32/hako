CREATE TABLE `tag_duplicate_dismissals` (
	`tag_a_id` text NOT NULL,
	`tag_b_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`tag_a_id`, `tag_b_id`),
	FOREIGN KEY (`tag_a_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_b_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
DROP INDEX `tags_name_unique`;--> statement-breakpoint
ALTER TABLE `tags` ADD `name_key` text NOT NULL DEFAULT '';--> statement-breakpoint
ALTER TABLE `tags` ADD `created_by` text NOT NULL DEFAULT 'user';--> statement-breakpoint
ALTER TABLE `tags` ADD `status` text NOT NULL DEFAULT 'confirmed';--> statement-breakpoint
ALTER TABLE `tags` ADD `updated_at` integer NOT NULL DEFAULT 0;--> statement-breakpoint
UPDATE `tags` SET `name_key` = `name`, `updated_at` = `created_at`, `created_by` = coalesce((SELECT `actor` FROM `activity_log` WHERE `activity_log`.`action` = 'tag.created' AND `activity_log`.`target_id` = `tags`.`id` AND `activity_log`.`actor` LIKE 'apiKey:%' ORDER BY `activity_log`.`created_at` LIMIT 1), 'user');--> statement-breakpoint
CREATE UNIQUE INDEX `tags_name_key_unique` ON `tags` (`name_key`);