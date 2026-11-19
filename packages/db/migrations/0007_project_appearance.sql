DROP INDEX `projects_name_unique`;--> statement-breakpoint
ALTER TABLE `projects` ADD `color` text DEFAULT 'neutral' NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `icon` text DEFAULT 'dot' NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `position` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `deleted_at` integer;--> statement-breakpoint
ALTER TABLE `projects` ADD `deletion_id` text REFERENCES deletions(id);--> statement-breakpoint
UPDATE `projects` SET `position` = (SELECT count(*) FROM `projects` AS `p2` WHERE lower(`p2`.`name`) < lower(`projects`.`name`) OR (lower(`p2`.`name`) = lower(`projects`.`name`) AND `p2`.`id` < `projects`.`id`));--> statement-breakpoint
CREATE INDEX `projects_position_idx` ON `projects` (`position`);--> statement-breakpoint
CREATE UNIQUE INDEX `projects_name_unique` ON `projects` (lower("name")) WHERE "deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE `deletions` ADD `project_id` text REFERENCES projects(id) ON DELETE SET NULL;
