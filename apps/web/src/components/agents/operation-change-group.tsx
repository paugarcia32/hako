import type { OperationChange } from "@hako/schemas";
import { FieldDiff, TagChip } from "@hako/ui";
import { fieldLabel, simpleChangeText } from "../../lib/agent-labels.js";
import { hako } from "../../lib/hako-client.js";
import type { TargetChangeGroup } from "../../models/target-change-group.js";
import { MarkdownContent } from "../items/markdown-content.js";
import { TargetLink } from "./target-link.js";

type Props = { change: OperationChange };
type GroupProps = { group: TargetChangeGroup };
type ImageProps = { assetId: string | undefined; label: string };

function Thumbnail({ assetId, label }: ImageProps) {
  return assetId ? (
    <img
      src={hako.assetUrl(assetId, "card")}
      alt={label}
      className="h-20 w-32 rounded-md border object-cover"
    />
  ) : (
    <span className="flex h-20 w-32 items-center justify-center rounded-md border text-faint text-xs">
      {label}
    </span>
  );
}

function ChangeBody({ change }: Props) {
  switch (change.kind) {
    case "fields":
      return (
        <div className="flex flex-col gap-3">
          {change.fields.map((field) => (
            <FieldDiff
              key={field.field}
              field={fieldLabel(field.field)}
              {...(field.from !== undefined && { from: field.from })}
              {...(field.to !== undefined && { to: field.to })}
            />
          ))}
        </div>
      );
    case "tags":
      return (
        <div className="flex flex-wrap gap-2">
          {change.added.map((tag) => (
            <TagChip key={`+${tag}`} label={`+ ${tag}`} />
          ))}
          {change.removed.map((tag) => (
            <TagChip key={`-${tag}`} label={`− ${tag}`} variant="suggested" />
          ))}
          {change.created.length > 0 && (
            <span className="text-tertiary text-xs">New tags: {change.created.join(", ")}</span>
          )}
        </div>
      );
    case "moved":
      return (
        <p className="text-secondary text-sm">
          Moved from {change.from ? <TargetLink target={change.from} /> : "no project"} to{" "}
          {change.to ? <TargetLink target={change.to} /> : "no project"}
        </p>
      );
    case "note":
      return change.text !== undefined ? (
        <div className="rounded-md border p-3">
          <MarkdownContent markdown={change.text} />
        </div>
      ) : (
        <p className="text-tertiary text-sm">The note's text was not kept.</p>
      );
    case "image":
      return (
        <div className="flex items-center gap-3">
          <Thumbnail assetId={change.from} label="No image" />
          <span aria-hidden="true" className="text-tertiary">
            →
          </span>
          <Thumbnail assetId={change.to} label="No image" />
        </div>
      );
    default:
      return <p className="text-secondary text-sm">{simpleChangeText(change)}</p>;
  }
}

export function OperationChangeGroup({ group }: GroupProps) {
  return (
    <article className="flex flex-col gap-3 border-b py-4 last:border-b-0">
      {group.target && (
        <h2 className="text-sm-medium">
          <TargetLink target={group.target} />
        </h2>
      )}
      {group.changes.map((change, i) => (
        // Changes have no id, and the list never reorders.
        <ChangeBody key={i} change={change} />
      ))}
    </article>
  );
}
