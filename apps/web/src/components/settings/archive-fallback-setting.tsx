import { SettingsRow, Switch, useToast } from "@hako/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { settingsQuery } from "../../queries/library-queries.js";

const labelId = "archive-fallback-label";

export function ArchiveFallbackSetting() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const save = useMutation({
    mutationFn: (archiveFallback: boolean) => hako.settings.update({ archiveFallback }),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsQuery.queryKey, saved);
      toast.show({
        message: saved.archiveFallback
          ? "Hako will look in the Wayback Machine"
          : "Hako won't use the Wayback Machine",
        tone: "success",
      });
    },
    onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
  });

  return (
    <SettingsRow
      labelId={labelId}
      label="Use the Wayback Machine when a page can't be read"
      description="Sends the address of pages Hako can't read to archive.org to look for a saved copy."
    >
      <Switch
        aria-labelledby={labelId}
        checked={settings.data?.archiveFallback ?? false}
        disabled={!settings.data || save.isPending}
        onCheckedChange={(next) => save.mutate(next)}
      />
    </SettingsRow>
  );
}
