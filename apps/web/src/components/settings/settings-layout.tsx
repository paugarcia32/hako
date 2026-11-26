import { Outlet } from "@tanstack/react-router";
import { SettingsNav } from "./settings-nav.js";

export function SettingsLayout() {
  return (
    <>
      <SettingsNav />
      <div className="min-w-0 flex-1 bg-surface md:border-l">
        <div className="@container flex max-w-220 flex-col gap-6 px-4 py-6 md:px-8 md:py-12">
          <Outlet />
        </div>
      </div>
    </>
  );
}
