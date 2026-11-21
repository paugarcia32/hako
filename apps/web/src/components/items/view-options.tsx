import {
  type ItemGroupBy,
  type ItemSort,
  itemGroupBys,
  itemSorts,
  type SmartView,
} from "@hako/schemas";
import { IconButton, Popover, Select, type SelectOption, useToast } from "@hako/ui";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { statusSortLabels } from "../../lib/status-sort-labels.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = { view: SmartView; canSortByRelevance: boolean };

const sortOptions: SelectOption[] = Object.entries(statusSortLabels).map(([value, label]) => ({
  value,
  label,
}));
const relevance: SelectOption = { value: "relevance", label: "Relevance" };
const groupOptions: SelectOption[] = [
  { value: "none", label: "No grouping" },
  { value: "project", label: "Project" },
  { value: "status", label: "Status" },
  { value: "type", label: "Type" },
];

export function ViewOptions({ view, canSortByRelevance }: Props) {
  const toast = useToast();
  const update = useLibraryMutation((changes: { sort?: ItemSort; groupBy?: ItemGroupBy }) =>
    hako.smartViews.update(view.id, changes),
  );

  function save(changes: { sort?: ItemSort; groupBy?: ItemGroupBy }) {
    update.mutate(changes, {
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  return (
    <Popover align="end" className="w-60" trigger={<IconButton icon="sort" label="View options" />}>
      <div className="flex flex-col gap-3">
        <Select
          label="Sort"
          size="sm"
          value={view.sort}
          options={canSortByRelevance ? [relevance, ...sortOptions] : sortOptions}
          onValueChange={(value) => {
            const sort = itemSorts.find((s) => s === value);
            if (sort) save({ sort });
          }}
        />
        <Select
          label="Group by"
          size="sm"
          value={view.groupBy}
          options={groupOptions}
          onValueChange={(value) => {
            const groupBy = itemGroupBys.find((g) => g === value);
            if (groupBy) save({ groupBy });
          }}
        />
      </div>
    </Popover>
  );
}
