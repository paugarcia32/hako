CREATE TABLE `chunks` (
	`id` integer PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`ord` integer NOT NULL,
	`text` text NOT NULL,
	`heading_path` text,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `chunks_item_idx` ON `chunks` (`item_id`,`ord`);--> statement-breakpoint
ALTER TABLE `item_content` ADD `index_version` integer;--> statement-breakpoint
CREATE VIRTUAL TABLE `chunks_fts` USING fts5(`text`, `heading_path`, content='chunks', content_rowid='id', tokenize='unicode61 remove_diacritics 2');
--> statement-breakpoint
CREATE TRIGGER `chunks_fts_insert` AFTER INSERT ON `chunks` BEGIN
	INSERT INTO `chunks_fts`(rowid, `text`, `heading_path`) VALUES (new.`id`, new.`text`, new.`heading_path`);
END;
--> statement-breakpoint
CREATE TRIGGER `chunks_fts_delete` AFTER DELETE ON `chunks` BEGIN
	INSERT INTO `chunks_fts`(`chunks_fts`, rowid, `text`, `heading_path`) VALUES ('delete', old.`id`, old.`text`, old.`heading_path`);
END;
--> statement-breakpoint
CREATE TRIGGER `chunks_fts_update` AFTER UPDATE ON `chunks` BEGIN
	INSERT INTO `chunks_fts`(`chunks_fts`, rowid, `text`, `heading_path`) VALUES ('delete', old.`id`, old.`text`, old.`heading_path`);
	INSERT INTO `chunks_fts`(rowid, `text`, `heading_path`) VALUES (new.`id`, new.`text`, new.`heading_path`);
END;
--> statement-breakpoint
CREATE VIRTUAL TABLE `items_fts` USING fts5(`item_id` UNINDEXED, `title`, `description`, `site_name`, `url`, tokenize='unicode61 remove_diacritics 2');
--> statement-breakpoint
INSERT INTO `items_fts`(`item_id`, `title`, `description`, `site_name`, `url`) SELECT `id`, `title`, `description`, `site_name`, `url` FROM `items`;
--> statement-breakpoint
CREATE TRIGGER `items_fts_insert` AFTER INSERT ON `items` BEGIN
	INSERT INTO `items_fts`(`item_id`, `title`, `description`, `site_name`, `url`) VALUES (new.`id`, new.`title`, new.`description`, new.`site_name`, new.`url`);
END;
--> statement-breakpoint
CREATE TRIGGER `items_fts_delete` AFTER DELETE ON `items` BEGIN
	DELETE FROM `items_fts` WHERE `item_id` = old.`id`;
END;
--> statement-breakpoint
CREATE TRIGGER `items_fts_update` AFTER UPDATE OF `title`, `description`, `site_name`, `url` ON `items` BEGIN
	DELETE FROM `items_fts` WHERE `item_id` = old.`id`;
	INSERT INTO `items_fts`(`item_id`, `title`, `description`, `site_name`, `url`) VALUES (new.`id`, new.`title`, new.`description`, new.`site_name`, new.`url`);
END;
