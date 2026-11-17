CREATE TABLE `item_content` (
	`item_id` text PRIMARY KEY NOT NULL,
	`content_md` text NOT NULL,
	`word_count` integer NOT NULL,
	`extracted_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`payload` text NOT NULL,
	`dedupe_key` text,
	`status` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`max_attempts` integer NOT NULL,
	`run_at` integer NOT NULL,
	`locked_at` integer,
	`last_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `jobs_status_run_at_idx` ON `jobs` (`status`,`run_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `jobs_active_dedupe_key_unique` ON `jobs` (`dedupe_key`) WHERE "jobs"."status" in ('queued', 'running');--> statement-breakpoint
ALTER TABLE `items` ADD `title_source` text DEFAULT 'default' NOT NULL;--> statement-breakpoint
ALTER TABLE `items` ADD `description` text;--> statement-breakpoint
ALTER TABLE `items` ADD `site_name` text;--> statement-breakpoint
ALTER TABLE `items` ADD `favicon_url` text;--> statement-breakpoint
ALTER TABLE `items` ADD `image_url` text;--> statement-breakpoint
ALTER TABLE `items` ADD `lang` text;--> statement-breakpoint
ALTER TABLE `items` ADD `fetch_status` text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `items` ADD `fetch_error` text;--> statement-breakpoint
ALTER TABLE `items` ADD `fetched_at` integer;--> statement-breakpoint
CREATE INDEX `items_fetch_status_idx` ON `items` (`fetch_status`);