CREATE TABLE `feed_entries` (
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
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `feed_entries_feed_guid_unique` ON `feed_entries` (`feed_id`,`guid`);--> statement-breakpoint
CREATE INDEX `feed_entries_feed_outcome_read_idx` ON `feed_entries` (`feed_id`,`outcome`,`read_at`);--> statement-breakpoint
CREATE INDEX `feed_entries_published_idx` ON `feed_entries` (`published_at`,`id`);--> statement-breakpoint
CREATE INDEX `feed_entries_item_idx` ON `feed_entries` (`item_id`);--> statement-breakpoint
CREATE TABLE `feeds` (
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
	FOREIGN KEY (`destination_project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `feeds_url_unique` ON `feeds` (`url`);--> statement-breakpoint
CREATE INDEX `feeds_next_fetch_idx` ON `feeds` (`next_fetch_at`);--> statement-breakpoint
ALTER TABLE `items` ADD `source_feed_id` text REFERENCES feeds(id) ON DELETE SET NULL;--> statement-breakpoint
CREATE INDEX `items_source_feed_idx` ON `items` (`source_feed_id`);