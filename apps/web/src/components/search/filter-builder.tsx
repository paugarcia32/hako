import { parseQuery, type QueryFilter, serializeFilter } from "@hako/query";
import type { BrokenRef } from "@hako/schemas";
import { Button, cx, Icon, Input, Popover } from "@hako/ui";
import { useEffect, useState } from "react";
import { filterKind } from "../../lib/filter-kinds.js";
import { toDraft, withFilters } from "../../lib/query-filters.js";
import { FilterEditor } from "./filter-editor.js";

type Props = {
  query: string;
  onChange(query: string): void;
  brokenRefs?: BrokenRef[];
};

type ChipProps = {
  filter: QueryFilter;
  broken: string[];
  onChange(filter: QueryFilter): void;
  onRemove(): void;
};

function chipLabel(filter: QueryFilter): string {
  const { label } = filterKind(filter.kind);
  const text = "values" in filter ? `${label}: ${filter.values.join(" or ")}` : label;
  return filter.negated ? `Not ${text.slice(0, 1).toLowerCase()}${text.slice(1)}` : text;
}

function brokenValues(filter: QueryFilter, refs: BrokenRef[]): string[] {
  if (!("values" in filter)) return [];
  return filter.values.filter((value) =>
    refs.some((ref) => ref.key === filter.kind && ref.value.toLowerCase() === value.toLowerCase()),
  );
}

function FilterChip({ filter, broken, onChange, onRemove }: ChipProps) {
  const [open, setOpen] = useState(false);
  const warning = broken.length > 0 ? `Not found: ${broken.join(", ")}` : undefined;
  return (
    <Popover
      align="start"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          title={warning}
          className={cx(
            "inline-flex h-6 max-w-72 cursor-pointer items-center gap-1 rounded-sm border px-2 text-xs transition-colors duration-fast ease-out hover:border-strong",
            warning ? "border-warning text-warning" : "border-default text-secondary",
          )}
        >
          {warning && <Icon name="warning" size="nav" label={warning} />}
          <span className="truncate">{chipLabel(filter)}</span>
        </button>
      }
    >
      <FilterEditor
        initial={toDraft(filter)}
        submitLabel="Update"
        onSubmit={(next) => {
          onChange(next);
          setOpen(false);
        }}
        onRemove={() => {
          onRemove();
          setOpen(false);
        }}
      />
    </Popover>
  );
}

export function FilterBuilder({ query, onChange, brokenRefs = [] }: Props) {
  const parsed = parseQuery(query);
  const [raw, setRaw] = useState(query);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setRaw(query);
  }, [query]);

  function replace(filters: QueryFilter[]) {
    onChange(withFilters(parsed, filters));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {parsed.filters.map((filter, index) => (
          <FilterChip
            key={`${index}:${serializeFilter(filter)}`}
            filter={filter}
            broken={brokenValues(filter, brokenRefs)}
            onChange={(next) => replace(parsed.filters.map((f, i) => (i === index ? next : f)))}
            onRemove={() => replace(parsed.filters.filter((_, i) => i !== index))}
          />
        ))}
        <Popover
          align="start"
          open={adding}
          onOpenChange={setAdding}
          trigger={
            <Button size="sm" variant="ghost" icon="plus">
              Add filter
            </Button>
          }
        >
          <FilterEditor
            initial={{ kind: "tag", values: [], negated: false }}
            submitLabel="Add"
            onSubmit={(filter) => {
              replace([...parsed.filters, filter]);
              setAdding(false);
            }}
          />
        </Popover>
      </div>
      <Input
        aria-label="Query"
        mono
        size="sm"
        icon="filter"
        value={raw}
        placeholder="tag:rust,go -status:archived"
        onChange={(event) => setRaw(event.target.value)}
        onBlur={() => {
          if (raw !== query) onChange(raw);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onChange(raw);
          }
        }}
      />
    </div>
  );
}
