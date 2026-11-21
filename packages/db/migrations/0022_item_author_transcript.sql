CREATE TABLE `item_transcripts` (
	`item_id` text PRIMARY KEY NOT NULL,
	`language` text NOT NULL,
	`auto` integer NOT NULL,
	`segments` text NOT NULL,
	`chapters` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `items` ADD `author` text;--> statement-breakpoint
ALTER TABLE `items` ADD `published_at` integer;