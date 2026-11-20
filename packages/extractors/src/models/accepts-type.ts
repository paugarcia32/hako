// Whether a response's MIME type (undefined when the server sent none) can be read.
export type AcceptsType = (mime: string | undefined) => boolean;
