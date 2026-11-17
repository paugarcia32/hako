import { type ReactNode, useState } from "react";
import type { AppPath } from "../models/app-path.js";
import type { SignedInSession } from "../models/signed-in-session.js";
import { secondaryButtonClass } from "./styles.js";

type Props = {
  session: SignedInSession;
  path: AppPath;
  navigate(path: AppPath): void;
  children: ReactNode;
};

const links: { path: AppPath; label: string }[] = [
  { path: "/", label: "Home" },
  { path: "/settings", label: "Settings" },
];

export function AppShell({ session, path, navigate, children }: Props) {
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await session.signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 dark:bg-stone-900 dark:text-stone-100">
      <header className="border-stone-200 border-b dark:border-stone-800">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-3">
          <span className="font-semibold tracking-tight">Hako</span>
          <nav className="flex gap-1">
            {links.map((link) => (
              <a
                key={link.path}
                href={link.path}
                aria-current={path === link.path ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(link.path);
                }}
                className="rounded-md px-2 py-1 text-sm text-stone-500 hover:text-stone-800 aria-[current=page]:bg-stone-200 aria-[current=page]:text-stone-900 dark:text-stone-400 dark:aria-[current=page]:bg-stone-800 dark:aria-[current=page]:text-stone-100 dark:hover:text-stone-100"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <span className="ml-auto hidden text-sm text-stone-500 sm:inline dark:text-stone-400">
            {session.email}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className={secondaryButtonClass}
          >
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">{children}</main>
    </div>
  );
}
