import { EmptyState } from "@hako/ui";
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { AppShell } from "./components/layout/app-shell.js";
import { RequireSession } from "./components/layout/require-session.js";
import { SettingsLayout } from "./components/settings/settings-layout.js";
import { AgentActivitySearch } from "./models/agent-activity-search.js";
import { FeedsPageSearch } from "./models/feeds-page-search.js";
import { ImportSettingsSearch } from "./models/import-settings-search.js";
import { ItemDetailSearch } from "./models/item-detail-search.js";
import { ItemPanelSearch } from "./models/item-panel-search.js";
import { JobsPageSearch } from "./models/jobs-page-search.js";
import { SearchPageSearch } from "./models/search-page-search.js";
import { SharePageSearch } from "./models/share-page-search.js";
import { StatusPageSearch } from "./models/status-page-search.js";
import { StatusSearch } from "./models/status-search.js";
import { TagsPageSearch } from "./models/tags-page-search.js";
import { TrashPageSearch } from "./models/trash-page-search.js";
import { AddPage } from "./pages/add-page.js";
import { AgentActivitySettingsPage } from "./pages/agent-activity-settings-page.js";
import { ApiKeysSettingsPage } from "./pages/api-keys-settings-page.js";
import { AppearanceSettingsPage } from "./pages/appearance-settings-page.js";
import { ExportSettingsPage } from "./pages/export-settings-page.js";
import { ExtensionSettingsPage } from "./pages/extension-settings-page.js";
import { FeedsPage } from "./pages/feeds-page.js";
import { FetchingSettingsPage } from "./pages/fetching-settings-page.js";
import { ImportSettingsPage } from "./pages/import-settings-page.js";
import { ItemDetailPage } from "./pages/item-detail-page.js";
import { JobsPage } from "./pages/jobs-page.js";
import { OperationDetailPage } from "./pages/operation-detail-page.js";
import { PreferencesSettingsPage } from "./pages/preferences-settings-page.js";
import { ProfileSettingsPage } from "./pages/profile-settings-page.js";
import { ProjectPage } from "./pages/project-page.js";
import { ProjectsPage } from "./pages/projects-page.js";
import { SearchPage } from "./pages/search-page.js";
import { SharePage } from "./pages/share-page.js";
import { SignedInInvitePage } from "./pages/signed-in-invite-page.js";
import { SmartViewPage } from "./pages/smart-view-page.js";
import { StatusPage } from "./pages/status-page.js";
import { TagPage } from "./pages/tag-page.js";
import { TagsPage } from "./pages/tags-page.js";
import { TrashPage } from "./pages/trash-page.js";
import { TrashSettingsPage } from "./pages/trash-settings-page.js";
import { TrashedItemPage } from "./pages/trashed-item-page.js";
import { UsersSettingsPage } from "./pages/users-settings-page.js";

const rootRoute = createRootRoute({
  component: () => (
    <RequireSession>
      {(session) => (
        <AppShell session={session}>
          <Outlet />
        </AppShell>
      )}
    </RequireSession>
  ),
  notFoundComponent: () => (
    <EmptyState title="Page not found" description="The address doesn't match any page in Hako." />
  ),
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  staticData: { fullBleed: true },
  component: SettingsLayout,
});

const routeTree = rootRoute.addChildren([
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/invite/$token",
    component: SignedInInvitePage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    validateSearch: (search) => StatusPageSearch.parse(search),
    component: () => (
      <StatusPage
        searchPlaceholder="Search Inbox"
        showPasteHint
        title="Inbox"
        status="inbox"
        emptyTitle="Inbox zero"
        emptyDescription="Everything is read, filed or archived. Press A to save something new."
        emptyTone="done"
      />
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/all",
    validateSearch: (search) => StatusPageSearch.parse(search),
    component: () => (
      <StatusPage
        searchPlaceholder="Search All"
        title="All"
        emptyTitle="Nothing saved yet"
        emptyDescription="Press A to add a link, or save pages with the browser extension."
      />
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/archived",
    validateSearch: (search) => StatusPageSearch.parse(search),
    component: () => (
      <StatusPage
        searchPlaceholder="Search Archive"
        title="Archive"
        status="archived"
        emptyTitle="Nothing archived"
        emptyDescription="Archived items land here, out of the way but still searchable."
      />
    ),
  }),
  createRoute({ getParentRoute: () => rootRoute, path: "/projects", component: ProjectsPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/projects/$projectId",
    validateSearch: (search) => StatusSearch.parse(search),
    component: ProjectPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/tags",
    validateSearch: (search) => TagsPageSearch.parse(search),
    component: TagsPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/tags/$tagName",
    validateSearch: (search) => StatusSearch.parse(search),
    component: TagPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/items/$itemId",
    validateSearch: (search) => ItemDetailSearch.parse(search),
    component: ItemDetailPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/search",
    validateSearch: (search) => SearchPageSearch.parse(search),
    component: SearchPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/add",
    component: AddPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/share",
    validateSearch: (search) => SharePageSearch.parse(search),
    component: SharePage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/views/$viewId",
    validateSearch: (search) => ItemPanelSearch.parse(search),
    component: SmartViewPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/trash",
    validateSearch: (search) => TrashPageSearch.parse(search),
    component: TrashPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/trash/items/$itemId",
    component: TrashedItemPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/feeds",
    validateSearch: (search) => FeedsPageSearch.parse(search),
    component: FeedsPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/feeds/$feedId",
    validateSearch: (search) => FeedsPageSearch.parse(search),
    component: FeedsPage,
  }),
  settingsRoute.addChildren([
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "/",
      beforeLoad: () => {
        throw redirect({ to: "/settings/profile" });
      },
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "profile",
      component: ProfileSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "appearance",
      component: AppearanceSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "preferences",
      component: PreferencesSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "api-keys",
      component: ApiKeysSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "agent-activity",
      validateSearch: (search) => AgentActivitySearch.parse(search),
      component: AgentActivitySettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "extension",
      component: ExtensionSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "import",
      validateSearch: (search) => ImportSettingsSearch.parse(search),
      component: ImportSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "export",
      component: ExportSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "fetching",
      component: FetchingSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "trash",
      component: TrashSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "users",
      component: UsersSettingsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "jobs",
      validateSearch: (search) => JobsPageSearch.parse(search),
      component: JobsPage,
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "imports/$importId",
      beforeLoad: ({ params }) => {
        throw redirect({
          to: "/settings/import",
          search: { tab: "history", import: params.importId },
        });
      },
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "agents/$keyId",
      beforeLoad: ({ params }) => {
        throw redirect({
          to: "/settings/agent-activity",
          search: { agent: params.keyId, period: "all" },
        });
      },
    }),
    createRoute({
      getParentRoute: () => settingsRoute,
      path: "agents/$keyId/operations/$operationId",
      component: OperationDetailPage,
    }),
  ]),
  ...(import.meta.env.DEV
    ? [
        createRoute({
          getParentRoute: () => rootRoute,
          path: "/dev/ui",
          component: lazyRouteComponent(
            () => import("./pages/ui-gallery-page.js"),
            "UiGalleryPage",
          ),
        }),
      ]
    : []),
]);

export const router = createRouter({ routeTree, defaultPreload: "intent" });
