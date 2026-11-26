import { type FeedRefreshMinutes, feedRefreshChoices } from "@hako/schemas";
import { Button, Select, SettingsRow, useToast } from "@hako/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { settingsQuery } from "../../queries/library-queries.js";
import { useOpml } from "../../queries/use-opml.js";

function intervalLabel(minutes: number): string {
  return minutes < 60 ? `Every ${minutes} min` : `Every ${minutes / 60} h`;
}

const intervalOptions = feedRefreshChoices.map((m) => ({
  value: String(m),
  label: intervalLabel(m),
}));

function parseInterval(value: string): FeedRefreshMinutes | undefined {
  return feedRefreshChoices.find((m) => String(m) === value);
}

export function FeedRefreshSetting() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const save = useMutation({
    mutationFn: (feedRefreshMinutes: FeedRefreshMinutes) =>
      hako.settings.update({ feedRefreshMinutes }),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsQuery.queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ["feeds"] });
      toast.show({
        message: `Feeds refresh ${intervalLabel(saved.feedRefreshMinutes).toLowerCase()}`,
        tone: "success",
      });
    },
    onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
  });

  return (
    <SettingsRow
      label="Refresh interval"
      description="How often Hako checks every feed for new posts."
    >
      <Select
        aria-label="Refresh interval"
        size="sm"
        className="w-32"
        disabled={!settings.data || save.isPending}
        value={String(settings.data?.feedRefreshMinutes ?? 60)}
        options={intervalOptions}
        onValueChange={(value) => {
          const minutes = parseInterval(value);
          if (minutes !== undefined) save.mutate(minutes);
        }}
      />
    </SettingsRow>
  );
}

export function OpmlImportSetting() {
  const opml = useOpml();
  return (
    <SettingsRow
      label="Feeds (OPML)"
      description="Follow the feeds from another reader's OPML file. Folders in the file are ignored."
    >
      <input
        ref={opml.input}
        type="file"
        accept=".opml,.xml,text/xml,text/x-opml"
        hidden
        onChange={(e) => opml.onFileChange(e.target.files?.[0])}
      />
      <Button size="sm" icon="upload" loading={opml.importing} onClick={opml.pickFile}>
        Import…
      </Button>
    </SettingsRow>
  );
}

export function OpmlExportSetting() {
  const opml = useOpml();
  return (
    <SettingsRow
      label="Feeds (OPML)"
      description="Download the feeds you follow to use them in another reader."
    >
      <Button size="sm" icon="download" onClick={() => void opml.exportOpml()}>
        Export
      </Button>
    </SettingsRow>
  );
}
