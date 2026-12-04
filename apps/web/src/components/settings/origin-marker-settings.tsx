import { SettingsRow, Switch } from "@hako/ui";
import {
  storeOriginMarkerPreference,
  useOriginMarkerPreference,
} from "../../lib/origin-marker-preference.js";

export function OriginMarkerSettings() {
  const preference = useOriginMarkerPreference();

  return (
    <>
      <SettingsRow
        label="Saved with the browser extension"
        description="Show “Added by Browser extension” on items saved from the extension."
        labelId="origin-marker-extension"
      >
        <Switch
          aria-labelledby="origin-marker-extension"
          checked={preference.extension}
          onCheckedChange={(extension) => storeOriginMarkerPreference({ ...preference, extension })}
        />
      </SettingsRow>
      <SettingsRow
        label="Added by agents"
        description="Show which agent added an item."
        labelId="origin-marker-agents"
      >
        <Switch
          aria-labelledby="origin-marker-agents"
          checked={preference.agents}
          onCheckedChange={(agents) => storeOriginMarkerPreference({ ...preference, agents })}
        />
      </SettingsRow>
    </>
  );
}
