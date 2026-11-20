import { jobErrorText } from "./job-messages.js";

export function fetchErrorMessage(code: string | undefined): string {
  return code ? jobErrorText({ code }).line : "The page could not be fetched.";
}
