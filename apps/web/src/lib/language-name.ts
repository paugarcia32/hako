// "es" becomes "Spanish": in English like the rest of the interface, whatever the browser's language.
// A code the runtime does not know is shown as it is.
export function languageName(code: string, locale = "en"): string {
  try {
    return new Intl.DisplayNames(locale, { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}
