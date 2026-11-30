import { IconButton } from "@hako/ui";
import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";

type Props = {
  onMenu(): void;
  onSearch(): void;
  onAddItem(): void;
};

export function MobileTopBar({ onMenu, onSearch, onAddItem }: Props) {
  const router = useRouter();
  const canGoBack = useCanGoBack();

  return (
    <header className="sticky top-0 z-20 box-content flex h-top-bar-height shrink-0 items-center gap-1 border-b bg-app px-2 pt-safe md:hidden">
      {canGoBack && (
        <span className="hidden standalone:inline-flex">
          <IconButton icon="arrowLeft" label="Back" onClick={() => router.history.back()} />
        </span>
      )}
      <IconButton icon="menu" label="Open menu" onClick={onMenu} />
      <Link to="/" className="flex-1 pl-1 text-base-medium text-primary no-underline">
        Hako
      </Link>
      <IconButton icon="search" label="Search" onClick={onSearch} />
      <IconButton icon="plus" label="Add item" onClick={onAddItem} />
    </header>
  );
}
