import type { ImportDetail } from "@hako/schemas";
import { droppedText, importFormatLabel, previewCountLines } from "../../lib/import-text.js";
import type { ImportFormValues } from "../../models/import-form-values.js";
import { ImportOptionsForm } from "./import-options-form.js";

type Props = {
  detail: ImportDetail;
  values: ImportFormValues;
  onChange(values: ImportFormValues): void;
};

export function ImportPreview({ detail, values, onChange }: Props) {
  const counts = detail.counts ? previewCountLines(detail.counts) : [];
  const dropped = droppedText(detail.dropped);
  return (
    <div className="flex flex-col gap-4">
      <p className="truncate text-secondary text-sm">
        <span className="text-primary">{detail.filename}</span> · {importFormatLabel(detail)}
      </p>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
        {counts.map((line) => (
          <li key={line} className="text-primary">
            {line}
          </li>
        ))}
      </ul>
      <ImportOptionsForm values={values} folders={detail.folders} onChange={onChange} />
      {dropped && (
        <p className="text-tertiary text-xs">
          <span className="text-secondary">Not kept: </span>
          {dropped}
        </p>
      )}
    </div>
  );
}
