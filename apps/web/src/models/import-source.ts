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
  accept: string;
};
