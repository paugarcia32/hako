import { type ApiKeySummary, accessLevels } from "@hako/schemas";
import { Icon } from "@hako/ui";
import { levelIcons, levelNames, levelSummaries } from "../../lib/access-level-labels.js";
import { keyCountLabel } from "../../lib/api-key-labels.js";

type Props = { activeKeys: ApiKeySummary[] };

export function PermissionLevels({ activeKeys }: Props) {
  return (
    <section aria-label="Permission levels" className="flex flex-col">
      <h2 className="mb-1 text-tertiary text-xs-medium">Permission levels</h2>
      {accessLevels.map((level) => (
        <div
          key={level}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-8 border-b py-4"
        >
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-2 text-base-medium text-primary">
              <Icon name={levelIcons[level]} size="nav" className="text-secondary" />
              {levelNames[level]}
            </span>
            <span className="text-secondary text-sm">{levelSummaries[level]}</span>
          </div>
          <span className="text-tertiary text-xs">
            {keyCountLabel(activeKeys.filter((key) => key.level === level).length)}
          </span>
        </div>
      ))}
    </section>
  );
}
