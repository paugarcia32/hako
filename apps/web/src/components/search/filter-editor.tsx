import type { QueryFilter } from "@hako/query";
import { Button, Checkbox, Input, Select } from "@hako/ui";
import { type FormEvent, useState } from "react";
import { filterKind, filterKinds } from "../../lib/filter-kinds.js";
import { fromDraft } from "../../lib/query-filters.js";
import type { FilterDraft } from "../../models/filter-draft.js";

type Props = {
  initial: FilterDraft;
  submitLabel: string;
  onSubmit(filter: QueryFilter): void;
  onRemove?(): void;
};

const kindOptions = filterKinds.map(({ kind, label }) => ({ value: kind, label }));

function splitNames(text: string): string[] {
  return text
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

export function FilterEditor({ initial, submitLabel, onSubmit, onRemove }: Props) {
  const [draft, setDraft] = useState(initial);
  const [names, setNames] = useState(initial.values.join(", "));
  const [error, setError] = useState<string>();
  const option = filterKind(draft.kind);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const values = option.input === "names" ? splitNames(names) : draft.values;
    const filter = fromDraft({ ...draft, values });
    if (!filter) {
      setError("Add at least one value");
      return;
    }
    onSubmit(filter);
  }

  function toggleChoice(choice: string, checked: boolean) {
    const values = checked
      ? [...draft.values, choice]
      : draft.values.filter((value) => value !== choice);
    setDraft({ ...draft, values });
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-64 flex-col gap-3">
      {!onRemove && (
        <Select
          label="Filter"
          size="sm"
          value={draft.kind}
          options={kindOptions}
          onValueChange={(kind) => {
            const next = filterKinds.find((k) => k.kind === kind);
            if (next) setDraft({ kind: next.kind, values: [], negated: draft.negated });
            setError(undefined);
          }}
        />
      )}
      {option.input === "names" && (
        <Input
          label={onRemove ? option.label : "Any of"}
          size="sm"
          autoFocus
          placeholder={draft.kind === "source" ? "user, agent or a key name" : "rust, go"}
          hint="Separate values with commas"
          value={names}
          error={error}
          onChange={(event) => {
            setNames(event.target.value);
            setError(undefined);
          }}
        />
      )}
      {option.input === "choices" && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-secondary text-xs-medium">Any of</legend>
          {option.choices?.map((choice) => (
            <Checkbox
              key={choice}
              label={`${choice.slice(0, 1).toUpperCase()}${choice.slice(1)}`}
              checked={draft.values.includes(choice)}
              onCheckedChange={(checked) => toggleChoice(choice, checked)}
            />
          ))}
          {error && <p className="text-danger text-xs">{error}</p>}
        </fieldset>
      )}
      <Checkbox
        label="Exclude matches"
        checked={draft.negated}
        onCheckedChange={(negated) => setDraft({ ...draft, negated })}
      />
      <div className="flex justify-end gap-2">
        {onRemove && (
          <Button size="sm" variant="ghost" icon="trash" onClick={onRemove}>
            Remove
          </Button>
        )}
        <Button size="sm" type="submit" variant="primary">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
