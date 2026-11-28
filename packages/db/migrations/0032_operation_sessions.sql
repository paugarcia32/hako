CREATE TABLE `__new_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`actor_name` text,
	`label` text NOT NULL,
	`undoes_operation_id` text,
	`undone_at` integer,
	`created_at` integer NOT NULL,
	`session_id` text NOT NULL,
	FOREIGN KEY (`undoes_operation_id`) REFERENCES `operations`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "operations_actor_check" CHECK("__new_operations"."actor" IN ('user', 'system') OR "__new_operations"."actor" GLOB 'apiKey:?*' OR "__new_operations"."actor" GLOB 'feed:?*')
);
--> statement-breakpoint
INSERT INTO `__new_operations`("id", "actor", "actor_name", "label", "undoes_operation_id", "undone_at", "created_at", "session_id")
WITH gap(ms) AS (
	SELECT coalesce((SELECT CAST(`value` AS INTEGER) FROM `app_settings` WHERE `key` = 'agentHistory.sessionGapMinutes' AND json_type(`value`) = 'integer'), 30) * 60000
),
marked AS (
	SELECT o.*, CASE WHEN o.`created_at` - lag(o.`created_at`) OVER (PARTITION BY o.`actor` ORDER BY o.`created_at`, o.`id`) <= (SELECT ms FROM gap) THEN 0 ELSE 1 END AS starts
	FROM `operations` AS o
),
numbered AS (
	SELECT *, sum(starts) OVER (PARTITION BY `actor` ORDER BY `created_at`, `id` ROWS UNBOUNDED PRECEDING) AS session_no FROM marked
)
SELECT "id", "actor", "actor_name", "label", "undoes_operation_id", "undone_at", "created_at",
	first_value("id") OVER (PARTITION BY "actor", session_no ORDER BY "created_at", "id")
FROM numbered;--> statement-breakpoint
DROP TABLE `operations`;--> statement-breakpoint
ALTER TABLE `__new_operations` RENAME TO `operations`;--> statement-breakpoint
CREATE INDEX `operations_created_idx` ON `operations` (`created_at`);--> statement-breakpoint
CREATE INDEX `operations_actor_idx` ON `operations` (`actor`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `operations_undoes_operation_idx` ON `operations` (`undoes_operation_id`);--> statement-breakpoint
CREATE INDEX `operations_session_idx` ON `operations` (`session_id`,`created_at`,`id`);
