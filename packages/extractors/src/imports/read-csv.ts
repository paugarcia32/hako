import { parse } from "csv-parse/sync";
import { CsvRecord } from "../models/csv-record.js";

const normalizeHeader = (header: string): string => header.trim().toLowerCase();

export function readCsvHeader(text: string): string[] | undefined {
  const rows: unknown = parse(text, { bom: true, to_line: 1, relax_column_count: true });
  if (!Array.isArray(rows) || !Array.isArray(rows[0])) return undefined;
  return rows[0].map((cell) => normalizeHeader(String(cell)));
}

export function readCsvRecords(text: string): CsvRecord[] {
  const rows: unknown = parse(text, {
    bom: true,
    columns: (header: string[]) => header.map(normalizeHeader),
    skip_empty_lines: true,
    relax_column_count: true,
    relax_quotes: true,
  });
  return CsvRecord.array().parse(rows);
}
