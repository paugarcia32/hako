CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`author` text NOT NULL,
	`author_name` text,
	`body_md` text NOT NULL,
	`index_version` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `notes_item_idx` ON `notes` (`item_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `notes_user_note_unique` ON `notes` (`item_id`) WHERE "notes"."author" = 'user';--> statement-breakpoint
ALTER TABLE `chunks` ADD `note_id` text REFERENCES notes(id) ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `chunks_note_idx` ON `chunks` (`note_id`);