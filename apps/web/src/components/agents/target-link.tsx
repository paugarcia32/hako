import type { TargetRef } from "@hako/schemas";
import { Link } from "@tanstack/react-router";

type Props = { target: TargetRef };

export function TargetLink({ target }: Props) {
  if (target.state === "missing") {
    return (
      <span className="text-secondary">
        {target.name} <span className="text-tertiary text-xs">· no longer exists</span>
      </span>
    );
  }
  const className = "text-primary underline-offset-2 hover:underline";
  if (target.kind === "item") {
    return target.state === "trashed" ? (
      <Link to="/trash/items/$itemId" params={{ itemId: target.id }} className={className}>
        {target.name} <span className="text-tertiary text-xs">· in trash</span>
      </Link>
    ) : (
      <Link to="/items/$itemId" params={{ itemId: target.id }} className={className}>
        {target.name}
      </Link>
    );
  }
  if (target.kind === "project" && target.state === "live") {
    return (
      <Link to="/projects/$projectId" params={{ projectId: target.id }} className={className}>
        {target.name}
      </Link>
    );
  }
  if (target.kind === "tag" && target.state === "live") {
    return (
      <Link to="/tags/$tagName" params={{ tagName: target.name }} className={className}>
        {target.name}
      </Link>
    );
  }
  return (
    <span className="text-primary">
      {target.name}
      {target.state === "trashed" && <span className="text-tertiary text-xs"> · in trash</span>}
    </span>
  );
}
