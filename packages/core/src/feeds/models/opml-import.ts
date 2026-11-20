export type OpmlImport = {
  added: number;
  existing: number;
  invalid: { url: string; reason: string }[];
};
