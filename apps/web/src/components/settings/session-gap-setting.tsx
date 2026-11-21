import { agentSessionGapLimits } from "@hako/schemas";
import { Input, SettingsRow, useToast } from "@hako/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { invalidateAgents } from "../../queries/agent-queries.js";
import { settingsQuery } from "../../queries/library-queries.js";

const { min, max } = agentSessionGapLimits;

function parseGap(draft: string): number | undefined {
  const value = Number(draft);
  return draft.trim() !== "" && Number.isInteger(value) && value >= min && value <= max
    ? value
    : undefined;
}

export function SessionGapSetting() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const [draft, setDraft] = useState<string>();
  const current = settings.data?.agentSessionGapMinutes;
  const shown = draft ?? (current === undefined ? "" : String(current));
  const parsed = parseGap(shown);
  const invalid = draft !== undefined && parsed === undefined;

  const save = useMutation({
    mutationFn: (agentSessionGapMinutes: number) =>
      hako.settings.update({ agentSessionGapMinutes }),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsQuery.queryKey, saved);
      void invalidateAgents(queryClient);
      setDraft(undefined);
      toast.show({
        message: `Session gap set to ${saved.agentSessionGapMinutes} minutes`,
        tone: "success",
      });
    },
    onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
  });

  function commit() {
    if (parsed !== undefined && parsed !== current) save.mutate(parsed);
    else if (parsed === current) setDraft(undefined);
  }

  return (
    <SettingsRow
      label="Session gap"
      description="Actions closer than this are grouped in one session. Changing it regroups the history."
    >
      <Input
        type="number"
        size="sm"
        aria-label="Session gap in minutes"
        className="w-28"
        min={min}
        max={max}
        step={1}
        value={shown}
        disabled={!settings.data || save.isPending}
        error={invalid ? `${min} to ${max} minutes` : undefined}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
      />
    </SettingsRow>
  );
}
