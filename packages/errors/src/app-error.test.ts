import { describe, expect, it } from "vitest";
import { AppError, ExternalError, NotFoundError, ValidationError } from "./app-error.js";

describe("AppError", () => {
  it("keeps code, message, details and cause", () => {
    const cause = new Error("boom");
    const err = new ValidationError("invalid_input", "Invalid input", { field: "url" }, { cause });

    expect(err).toBeInstanceOf(AppError);
    expect(err).toBeInstanceOf(Error);
    expect(err.code).toBe("invalid_input");
    expect(err.message).toBe("Invalid input");
    expect(err.details).toEqual({ field: "url" });
    expect(err.cause).toBe(cause);
  });

  it("uses the subclass name", () => {
    expect(new NotFoundError("item_not_found", "Item not found").name).toBe("NotFoundError");
  });

  it("is not retryable unless it is an external failure", () => {
    expect(new ValidationError("invalid_input", "Invalid").retryable).toBe(false);
    expect(new ExternalError("fetch_timeout", "Timed out").retryable).toBe(true);
    expect(new ExternalError("fetch_http_4xx", "Gone", {}, { retryable: false }).retryable).toBe(
      false,
    );
  });
});
