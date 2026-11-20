import { type TrashRetentionDays, trashRetentionChoices } from "@hako/schemas";
import { Select, SettingsRow, useToast } from "@hako/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { retentionLabel } from "../../lib/trash-labels.js";
import { settingsQuery } from "../../queries/library-queries.js";
import { ConfirmDialog } from "../shared/confirm-dialog.js";

const never = "never";
const options = [
  ...trashRetentionChoices.map((days) => ({ value: String(days), label: retentionLabel(days) })),
  { value: never, label: retentionLabel(null) },
];

function parseChoice(value: string): TrashRetentionDays {
  return trashRetentionChoices.find((days) => String(days) === value) ?? null;
}

function isShorter(next: TrashRetentionDays, current: TrashRetentionDays): next is 7 | 30 | 90 {
  return next !== null && (current === null || next < current);
}

export function TrashRetentionSetting() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const [pending, setPending] = useState<{ days: 7 | 30 | 90; itemCount: number }>();
  const save = useMutation({
    mutationFn: (trashRetentionDays: TrashRetentionDays) =>
      hako.settings.update({ trashRetentionDays }),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsQuery.queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ["trash"] });
      toast.show({
        message: `Trash retention set to ${retentionLabel(saved.trashRetentionDays).toLowerCase()}`,
        tone: "success",
      });
    },
    onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
  });
  const current = settings.data?.trashRetentionDays ?? null;

  async function choose(value: string) {
    const next = parseChoice(value);
    if (next === current) return;
    if (isShorter(next, current)) {
      const { itemCount } = await hako.trash.expiring(next);
      if (itemCount > 0) {
        setPending({ days: next, itemCount });
        return;
      }
    }
    save.mutate(next);
  }

  return (
    <>
      <SettingsRow
        label="Trash retention"
        description="How long deleted items wait in the trash before they're deleted forever."
      >
        <Select
          aria-label="Trash retention"
          size="sm"
          className="w-32"
          disabled={!settings.data || save.isPending}
          value={current === null ? never : String(current)}
          options={options}
          onValueChange={(value) =>
            void choose(value).catch((err: unknown) =>
              toast.show({ message: errorMessage(err), tone: "danger" }),
            )
          }
        />
      </SettingsRow>
      <ConfirmDialog
        open={pending !== undefined}
        onOpenChange={(open) => {
          if (!open) setPending(undefined);
        }}
        title={`Keep the trash for ${pending?.days ?? ""} days?`}
        description={`${pending?.itemCount ?? 0} item${pending?.itemCount === 1 ? "" : "s"} already in the trash will be deleted forever at the next cleanup.`}
        confirmLabel="Change retention"
        onConfirm={async () => {
          if (pending) await save.mutateAsync(pending.days);
        }}
      />
    </>
  );
}
