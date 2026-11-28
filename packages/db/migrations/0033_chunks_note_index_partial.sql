DROP INDEX `chunks_note_idx`;--> statement-breakpoint
CREATE INDEX `chunks_note_idx` ON `chunks` (`note_id`) WHERE "chunks"."note_id" IS NOT NULL;