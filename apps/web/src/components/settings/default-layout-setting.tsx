import { SmartViewLayout } from "@hako/schemas";
import { SegmentedControl, SettingsRow, useToast } from "@hako/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { layoutOptions } from "../../lib/layout-options.js";
import { settingsQuery } from "../../queries/library-queries.js";

export function DefaultLayoutSetting() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const save = useMutation({
    mutationFn: (defaultLayout: SmartViewLayout) => hako.settings.update({ defaultLayout }),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsQuery.queryKey, saved);
      toast.show({ message: `Default view set to ${saved.defaultLayout}`, tone: "success" });
    },
    onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
  });

  return (
    <SettingsRow
      label="Default view"
      description="How Inbox, projects, tags and other item pages open. Smart views keep their own view."
    >
      <SegmentedControl
        label="Default view"
        size="sm"
        options={layoutOptions}
        value={settings.data?.defaultLayout ?? ""}
        onValueChange={(next) => save.mutate(SmartViewLayout.parse(next))}
      />
    </SettingsRow>
  );
}
