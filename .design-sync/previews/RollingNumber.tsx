import { RollingNumber } from "@hako/ui";

export const Count = () => <RollingNumber value={178} className="text-tertiary text-xs" />;

export const HeaderCount = () => (
  <RollingNumber value="1,284 items" className="text-base text-tertiary" />
);
