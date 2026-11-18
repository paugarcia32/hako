import type { ItemSummary, ProjectSummary, UpdateItemInput } from "@hako/schemas";
import type { HakoClient } from "@hako/sdk";
import { useEffect, useState } from "react";
import { canOrganize } from "../lib/can-organize.js";
import { describeError } from "../lib/describe-error.js";
import { itemUrl } from "../lib/server-url.js";
import type { ConnectionError } from "../models/connection-error.js";
import { Favicon } from "./favicon.js";
import { OrganizeControls } from "./organize-controls.js";
import { buttonClass, errorTextClass, mutedTextClass } from "./styles.js";

type Props = {
  client: HakoClient;
  serverUrl: string;
  created: boolean;
  initialItem: ItemSummary;
  tabFaviconUrl: string | undefined;
};

const pollMs = 1500;
const maxPolls = 10;

export function SavedView({ client, serverUrl, created, initialItem, tabFaviconUrl }: Props) {
  const [item, setItem] = useState(initialItem);
  const [projects, setProjects] = useState<ProjectSummary[]>();
  const [error, setError] = useState<ConnectionError>();
  const [busy, setBusy] = useState(false);
  const pending = item.fetchStatus === "pending";

  useEffect(() => {
    if (!pending) return;
    let polls = 0;
    const timer = setInterval(async () => {
      polls += 1;
      if (polls >= maxPolls) clearInterval(timer);
      try {
        setItem(await client.items.get(initialItem.id));
      } catch {
        clearInterval(timer);
      }
    }, pollMs);
    return () => clearInterval(timer);
  }, [client, initialItem.id, pending]);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const me = await client.me(controller.signal);
        if (canOrganize(me)) setProjects(await client.projects.list(controller.signal));
      } catch (err) {
        if (!controller.signal.aborted) setError(describeError(err));
      }
    })();
    return () => controller.abort();
  }, [client]);

  async function handleChange(input: UpdateItemInput) {
    setBusy(true);
    setError(undefined);
    try {
      setItem(await client.items.update(item.id, input));
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="font-medium text-green-700 text-sm dark:text-green-400">
          {created ? "Saved" : "Already saved"}
        </p>
        <div className="flex items-center gap-2">
          <Favicon url={item.faviconUrl ?? tabFaviconUrl} />
          <p className="line-clamp-2 min-w-0 font-medium">{item.title}</p>
        </div>
        {pending && <p className={mutedTextClass}>Fetching the page…</p>}
      </div>

      {projects && (
        <OrganizeControls
          key={item.id}
          item={item}
          projects={projects}
          busy={busy}
          onChange={handleChange}
        />
      )}

      {error && (
        <p role="alert" className={errorTextClass}>
          {error.message}
        </p>
      )}

      <a
        href={itemUrl(serverUrl, item.id)}
        target="_blank"
        rel="noreferrer"
        className={`${buttonClass} block text-center`}
      >
        Open in Hako
      </a>
    </div>
  );
}
