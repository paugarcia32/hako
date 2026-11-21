ALTER TABLE `items` ADD `duration_seconds` integer;--> statement-breakpoint
UPDATE `items` SET `type` = 'video' WHERE `type` IN ('link', 'article') AND (
	`url` GLOB 'http*://youtube.com/watch*' OR `url` GLOB 'http*://www.youtube.com/watch*'
	OR `url` GLOB 'http*://m.youtube.com/watch*'
	OR `url` GLOB 'http*://youtube.com/shorts/*' OR `url` GLOB 'http*://www.youtube.com/shorts/*'
	OR `url` GLOB 'http*://m.youtube.com/shorts/*'
	OR `url` GLOB 'http*://youtu.be/*' OR `url` GLOB 'http*://www.youtu.be/*'
	OR `url` GLOB 'http*://vimeo.com/[0-9]*' OR `url` GLOB 'http*://www.vimeo.com/[0-9]*'
);--> statement-breakpoint
UPDATE `items` SET `type` = 'post' WHERE `type` IN ('link', 'article') AND (
	`url` GLOB 'http*://x.com/*/status/[0-9]*' OR `url` GLOB 'http*://www.x.com/*/status/[0-9]*'
	OR `url` GLOB 'http*://twitter.com/*/status/[0-9]*' OR `url` GLOB 'http*://www.twitter.com/*/status/[0-9]*'
	OR `url` GLOB 'http*://mobile.twitter.com/*/status/[0-9]*'
);
