-- Search-as-you-type ends the last word with `*`. Without a prefix index FTS5 walks every term
-- that starts with it (4.6 s for a two-letter prefix with 100k items). `prefix='2 3'` keeps
-- ready-made indexes for 2- and 3-character prefixes; longer ones are already narrow.
-- The triggers on `items` and `chunks` name these tables and survive the drop, so only the
-- tables are created again and filled.
DROP TABLE `items_fts`;--> statement-breakpoint
CREATE VIRTUAL TABLE `items_fts` USING fts5(`item_id` UNINDEXED, `title`, `description`, `site_name`, `url`, tokenize='unicode61 remove_diacritics 2', prefix='2 3');--> statement-breakpoint
INSERT INTO `items_fts`(`rowid`, `item_id`, `title`, `description`, `site_name`, `url`) SELECT r.`id`, i.`id`, i.`title`, i.`description`, i.`site_name`, i.`url` FROM `items` AS i JOIN `items_fts_rows` AS r ON r.`item_id` = i.`id`;--> statement-breakpoint
DROP TABLE `chunks_fts`;--> statement-breakpoint
CREATE VIRTUAL TABLE `chunks_fts` USING fts5(`text`, `heading_path`, content='chunks', content_rowid='id', tokenize='unicode61 remove_diacritics 2', prefix='2 3');--> statement-breakpoint
INSERT INTO `chunks_fts`(`chunks_fts`) VALUES ('rebuild');
