export const noteAuthors = ["user", "agent"] as const;
export type NoteAuthor = (typeof noteAuthors)[number];

export const userNoteAuthor = "user";
