CREATE TABLE `file_text` (
	`asset_id` text NOT NULL,
	`page` integer NOT NULL,
	`source` text NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`asset_id`, `page`),
	FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `assets` ADD `index_version` integer;