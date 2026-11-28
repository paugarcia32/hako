-- Drops the prefix indexes of 0028: they made inserts slower as the library grew.
DROP TABLE `items_fts`;--> statement-breakpoint
CREATE VIRTUAL TABLE `items_fts` USING fts5(`item_id` UNINDEXED, `title`, `description`, `site_name`, `url`, tokenize='unicode61 remove_diacritics 2');--> statement-breakpoint
INSERT INTO `items_fts`(`rowid`, `item_id`, `title`, `description`, `site_name`, `url`) SELECT r.`id`, i.`id`, i.`title`, i.`description`, i.`site_name`, i.`url` FROM `items` AS i JOIN `items_fts_rows` AS r ON r.`item_id` = i.`id`;--> statement-breakpoint
DROP TABLE `chunks_fts`;--> statement-breakpoint
CREATE VIRTUAL TABLE `chunks_fts` USING fts5(`text`, `heading_path`, content='chunks', content_rowid='id', tokenize='unicode61 remove_diacritics 2');--> statement-breakpoint
INSERT INTO `chunks_fts`(`chunks_fts`) VALUES ('rebuild');
