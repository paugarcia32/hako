DROP INDEX `jobs_status_run_at_idx`;--> statement-breakpoint
ALTER TABLE `jobs` ADD `batch_id` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `priority` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` ADD `cancel_requested_at` integer;--> statement-breakpoint
CREATE INDEX `jobs_claim_idx` ON `jobs` (`status`,"priority" desc,`run_at`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `jobs_batch_idx` ON `jobs` (`batch_id`,`status`);