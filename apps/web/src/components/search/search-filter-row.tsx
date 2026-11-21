import { parseQuery, QueryItemType } from "@hako/query";
import { Button, Icon, Menu, Popover } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { appendFilter } from "../../lib/append-filter.js";
import { withFilters } from "../../lib/query-filters.js";
import { filterChips, removeFilterAt } from "../../lib/search-filters.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { FilterEditor } from "./filter-editor.js";

type Props = {
  query: string;
  onChange(query: string): void;
  onSaveSmartView(): void;
};

const pillClass =
  "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-strong bg-surface pr-2 pl-3 text-secondary text-xs-medium transition-colors duration-fast ease-out hover:bg-hover hover:text-primary";

function PillButton({ label, aria }: { label: string; aria: string }) {
  return (
    <button type="button" aria-label={aria} className={pillClass}>
      {label}
      <Icon name="chevronDown" size="nav" />
    </button>
  );
}

export function SearchFilterRow({ query, onChange, onSaveSmartView }: Props) {
  const projects = useQuery(projectsQuery);
  const [tagOpen, setTagOpen] = useState(false);
  const chips = filterChips(query);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Menu
        trigger={<PillButton label="Type" aria="Filter by type" />}
        items={QueryItemType.options.map((type) => ({
          label: `${type.slice(0, 1).toUpperCase()}${type.slice(1)}`,
          onSelect: () => onChange(appendFilter(query, "type", type)),
        }))}
      />
      <Menu
        trigger={<PillButton label="Project" aria="Filter by project" />}
        items={
          projects.data && projects.data.length > 0
            ? projects.data.map((project) => ({
                label: project.name,
                dot: colorToken(project.color) ?? "text-tertiary",
                onSelect: () => onChange(appendFilter(query, "project", project.name)),
              }))
            : [{ label: "No projects yet", disabled: true, onSelect: () => {} }]
        }
      />
      <Popover
        align="start"
        open={tagOpen}
        onOpenChange={setTagOpen}
        trigger={<PillButton label="Tag" aria="Filter by tag" />}
      >
        <FilterEditor
          initial={{ kind: "tag", values: [], negated: false }}
          submitLabel="Add"
          onSubmit={(filter) => {
            const parsed = parseQuery(query);
            onChange(withFilters(parsed, [...parsed.filters, filter]));
            setTagOpen(false);
          }}
        />
      </Popover>
      {chips.map(({ index, label }) => (
        <span
          key={`${index}:${label}`}
          className="inline-flex h-7 items-center gap-1 rounded-full border border-strong bg-hover pr-1 pl-3 text-primary"
        >
          <span className="font-mono text-mono-xs">{label}</span>
          <button
            type="button"
            aria-label={`Remove ${label}`}
            onClick={() => onChange(removeFilterAt(query, index))}
            className="inline-grid size-5 cursor-pointer place-items-center rounded-full text-secondary hover:bg-surface hover:text-primary"
          >
            <Icon name="x" size="nav" />
          </button>
        </span>
      ))}
      <div className="flex-1" />
      <Button icon="filter" onClick={onSaveSmartView}>
        Save as smart view
      </Button>
    </div>
  );
}
