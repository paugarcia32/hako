ALTER TABLE `operations` ADD `actor_name` text;--> statement-breakpoint
CREATE INDEX `operations_actor_idx` ON `operations` (`actor`,`created_at`,`id`);--> statement-breakpoint
UPDATE `operations` SET `actor_name` = (SELECT `name` FROM `apikey` WHERE 'apiKey:' || `apikey`.`id` = `operations`.`actor`) WHERE `actor` LIKE 'apiKey:%';
