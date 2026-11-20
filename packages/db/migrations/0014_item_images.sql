CREATE TABLE `assets` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text,
	`kind` text NOT NULL,
	`source` text NOT NULL,
	`origin_url` text,
	`mime` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`bytes` integer NOT NULL,
	`sha256` text NOT NULL,
	`created_at` integer NOT NULL,
	`released_at` integer,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `assets_item_idx` ON `assets` (`item_id`);--> statement-breakpoint
CREATE INDEX `assets_released_idx` ON `assets` (`released_at`);--> statement-breakpoint
ALTER TABLE `items` ADD `image_asset_id` text REFERENCES assets(id) ON DELETE set null;