CREATE TABLE `smart_views` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`query` text NOT NULL,
	`icon` text DEFAULT 'filter' NOT NULL,
	`color` text DEFAULT 'neutral' NOT NULL,
	`layout` text DEFAULT 'list' NOT NULL,
	`sort` text DEFAULT 'newest' NOT NULL,
	`group_by` text DEFAULT 'none' NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `smart_views_name_unique` ON `smart_views` (lower("name"));--> statement-breakpoint
CREATE INDEX `smart_views_position_idx` ON `smart_views` (`position`);