import { ExternalError } from "@hako/errors";
import type { FetchedFile } from "../models/fetch-file.js";

// The URL serves a file (a PDF, an image, text), not a page. The page fetcher hands the bytes up
// with this error so a file is downloaded once; `fetch_item` turns the item into that file.
export class ServedFileError extends ExternalError {
  constructor(readonly file: FetchedFile) {
    super(
      "fetch_served_file",
      "The URL serves a file, not a page",
      { url: file.url },
      { retryable: false },
    );
  }
}
