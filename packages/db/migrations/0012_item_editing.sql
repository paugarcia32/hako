ALTER TABLE `items` ADD `edited_fields` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
UPDATE `items` SET `edited_fields` = '["title"]' WHERE `title_source` = 'user';
