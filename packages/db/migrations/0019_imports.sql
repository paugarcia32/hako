CREATE TABLE `import_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`import_id` text NOT NULL,
	`position` integer NOT NULL,
	`url` text NOT NULL,
	`url_normalized` text,
	`title` text,
	`note` text,
	`description` text,
	`image_url` text,
	`tags` text NOT NULL,
	`folders` text NOT NULL,
	`added_at` integer,
	`status` text,
	`match` text,
	`outcome` text NOT NULL,
	`item_id` text,
	`error_code` text,
	FOREIGN KEY (`import_id`) REFERENCES `imports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `import_entries_position_unique` ON `import_entries` (`import_id`,`position`);--> statement-breakpoint
CREATE INDEX `import_entries_outcome_idx` ON `import_entries` (`import_id`,`outcome`,`position`);--> statement-breakpoint
CREATE TABLE `imports` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`format` text NOT NULL,
	`csv_profile` text,
	`filename` text NOT NULL,
	`bytes` integer NOT NULL,
	`actor` text NOT NULL,
	`options` text,
	`preview` text,
	`operation_id` text,
	`error_code` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`started_at` integer,
	`finished_at` integer
);
--> statement-breakpoint
CREATE INDEX `imports_created_idx` ON `imports` (`created_at`,`id`);