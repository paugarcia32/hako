export type ImportSourceId =
  | "browser"
  | "pocket"
  | "raindrop"
  | "pinboard"
  | "instapaper"
  | "readwise"
  | "urls";

export type ImportSource = {
  id: ImportSourceId;
  label: string;
  hint: string;
  // The `accept` of the file picker; the server still sniffs the real format.
  accept: string;
};
