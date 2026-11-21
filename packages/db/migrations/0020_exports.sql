CREATE TABLE `exports` (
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
	`expires_at` integer
);
--> statement-breakpoint
CREATE INDEX `exports_created_idx` ON `exports` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `exports_status_expires_idx` ON `exports` (`status`,`expires_at`);