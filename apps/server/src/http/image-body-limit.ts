import { ValidationError } from "@hako/core/errors";
import { maxImageBytes } from "@hako/extractors";
import { bodyLimit } from "hono/body-limit";

// The image plus room for the multipart envelope.
export const imageBodyLimit = bodyLimit({
  maxSize: maxImageBytes + 64 * 1024,
  onError: () => {
    throw new ValidationError("image_too_large", "The image is larger than 10 MB", {});
  },
});
