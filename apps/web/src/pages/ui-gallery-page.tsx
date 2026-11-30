import {
  ActivityIndicator,
  Button,
  Checkbox,
  ColorPicker,
  CommandPalette,
  Dialog,
  DiscoveredFeedOption,
  Drawer,
  EmptyState,
  FeedEntryRow,
  FeedFailingBanner,
  FetchErrorCard,
  FetchIndicator,
  Icon,
  IconButton,
  type IconName,
  IconPicker,
  Input,
  iconGlyphs,
  JobRow,
  Kbd,
  Menu,
  OriginMarker,
  ProjectBadge,
  type ProjectIconName,
  SearchInput,
  SegmentedControl,
  Select,
  SettingsRow,
  SettingsSection,
  SidebarItem,
  SidebarSection,
  SidePanel,
  Skeleton,
  Spinner,
  StatusPill,
  Switch,
  Tabs,
  TabsPanel,
  TagChip,
  TagOriginIcon,
  TagTableHeader,
  TagTableRow,
  Textarea,
  Tooltip,
  TrashEntryRow,
  TypeIcon,
  useToast,
} from "@hako/ui";
import { type ReactNode, useState } from "react";
import { useTheme } from "../lib/app-context.js";
import type { ThemeChoice } from "../models/theme-choice.js";

type SectionProps = { title: string; children: ReactNode };
type PanelProps = { theme: "light" | "dark" };
type LineProps = { children: ReactNode };

const iconNames = Object.keys(iconGlyphs).filter((name): name is IconName => name in iconGlyphs);
const themeChoices: ThemeChoice[] = ["light", "dark", "system"];

function Section({ title, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-3 border-b pb-6 last:border-b-0">
      <h2 className="text-tertiary text-xs-medium uppercase tracking-wide">{title}</h2>
      {children}
    </section>
  );
}

function ProjectPickersDemo() {
  const [color, setColor] = useState("teal");
  const [icon, setIcon] = useState<ProjectIconName>("dot");
  const token = color === "neutral" ? undefined : `project-${color}`;
  return (
    <div className="flex flex-col gap-3">
      <ColorPicker
        label="Color"
        value={color}
        onValueChange={setColor}
        options={[
          { value: "neutral", label: "No color" },
          { value: "teal", label: "Teal", token: "project-teal" },
          { value: "sky", label: "Sky", token: "project-sky" },
          { value: "rose", label: "Rose", token: "project-rose" },
        ]}
      />
      <IconPicker
        label="Icon"
        value={icon}
        onValueChange={setIcon}
        color={token}
        icons={["dot", "folder", "code", "rocket", "book", "star", "leaf", "coffee"]}
      />
      <ProjectBadge name="Preview" color={token} icon={icon} />
    </div>
  );
}

function TrashRowsDemo() {
  const [selected, setSelected] = useState(false);
  const [expanded, setExpanded] = useState(true);
  return (
    <ul className="flex flex-col gap-px">
      <TrashEntryRow
        icon="article"
        name="Designing software that stays out of the way"
        label="Designing software that stays out of the way"
        deletedLabel="Deleted 2 h ago"
        purgeLabel="deleted forever in 30 days"
        selected={selected}
        onSelectedChange={setSelected}
        onRestore={() => undefined}
      />
      <TrashEntryRow
        icon="layers"
        name="8 items"
        label="8 items"
        origin={<OriginMarker origin="agent" label="Deleted by an agent" compact />}
        deletedLabel="Deleted Nov 12"
        purgeLabel="deleted forever in 23 days"
        selected={!selected}
        onSelectedChange={(on) => setSelected(!on)}
        onRestore={() => undefined}
        expanded={expanded}
        onExpandedChange={setExpanded}
      >
        <p className="py-2 text-tertiary text-xs">The items of the deletion are listed here.</p>
      </TrashEntryRow>
    </ul>
  );
}

function FeedsDemo() {
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState("atom");
  return (
    <div className="flex flex-col gap-4">
      <FeedFailingBanner
        feedName="Kernel Weekly"
        since="since Nov 12"
        reason="The site refused the feed"
        url="kernelweekly.net/feed.xml"
        onRetry={() => undefined}
        onChangeUrl={() => undefined}
        onUnsubscribe={() => undefined}
      />
      <ul className="flex flex-col gap-px">
        <FeedEntryRow
          feedName="Fieldnotes"
          feedIcon="rss"
          title="Backups you have actually restored"
          summary="A ten-minute restore drill tells you more than a month of green checkmarks."
          time="09:12"
          unread
          active={active === 0}
          onFocusRow={() => setActive(0)}
          onOpen={() => undefined}
          onSave={() => undefined}
          onToProject={() => undefined}
          onDismiss={() => undefined}
        />
        <FeedEntryRow
          feedName="Fieldnotes"
          feedIcon="rss"
          title="SQLite pragmas worth setting on day one"
          summary="journal_mode, synchronous, foreign_keys, and busy_timeout."
          time="06:48"
          unread={false}
          saved="Saved to Inbox"
          active={active === 1}
          onFocusRow={() => setActive(1)}
          onOpen={() => undefined}
          onDismiss={() => undefined}
        />
      </ul>
      <fieldset className="flex max-w-md flex-col gap-2">
        <DiscoveredFeedOption
          name="gallery-feeds"
          value="atom"
          checked={picked === "atom"}
          onSelect={setPicked}
          title="Slow Build · All posts"
          url="slowbuild.dev/atom.xml"
          format="Atom"
          detail="About 3 posts a month · last one 4 days ago"
        />
        <DiscoveredFeedOption
          name="gallery-feeds"
          value="rss"
          checked={picked === "rss"}
          onSelect={setPicked}
          title="Slow Build · Short notes"
          url="slowbuild.dev/notes/rss.xml"
          format="RSS"
          detail="About 12 posts a month · last one yesterday"
        />
      </fieldset>
    </div>
  );
}

function Line({ children }: LineProps) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

function Interactive() {
  const toast = useToast();
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(true);
  const [segment, setSegment] = useState("inbox");
  const [view, setView] = useState("list");
  const [tab, setTab] = useState("keys");
  const [level, setLevel] = useState("read");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  return (
    <>
      <Section title="Inputs">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" placeholder="Laptop CLI" hint="Shown in the key list." />
          <Input
            label="URL"
            mono
            placeholder="https://"
            defaultValue="https://fieldnotes.dev/calm-tools"
          />
          <Input
            label="With error"
            defaultValue="not a url"
            error="Enter a full URL, starting with https://"
          />
          <Input label="Disabled" disabled defaultValue="Can't touch this" />
          <SearchInput aria-label="Search" />
          <Input size="sm" icon="tag" placeholder="Small input" aria-label="Small input" />
          <Select
            label="Level"
            value={level}
            onValueChange={setLevel}
            options={[
              { value: "read", label: "Read only" },
              { value: "add", label: "Read and add" },
              { value: "reorganize", label: "Read, add and reorganize" },
            ]}
          />
          <Textarea label="Note" placeholder="Why you saved it" />
        </div>
        <Line>
          <Checkbox checked={checked} onCheckedChange={setChecked} label="Checked" />
          <Checkbox checked={false} onCheckedChange={() => undefined} label="Unchecked" />
          <Checkbox checked disabled onCheckedChange={() => undefined} label="Disabled" />
          <Switch checked={on} onCheckedChange={setOn} aria-label="Switch" />
          <Switch checked={false} onCheckedChange={() => undefined} aria-label="Off" />
          <Switch checked disabled onCheckedChange={() => undefined} aria-label="Disabled switch" />
        </Line>
      </Section>

      <Section title="Navigation">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-lg bg-app p-3">
            <div className="flex flex-col gap-px">
              <SidebarItem icon="inbox" label="Inbox" count={12} active />
              <SidebarItem icon="layers" label="All" count={348} />
              <SidebarItem icon="activity" label="Fetching 3 items…" spin />
            </div>
            <SidebarSection
              label="Projects"
              action={<IconButton icon="plus" label="New project" size="sm" />}
            >
              <SidebarItem dot="project-teal" label="Research" count={24} />
              <SidebarItem dot="project-rose" label="Side projects" count={8} />
              <SidebarItem icon="folder" label="No color" count={3} />
            </SidebarSection>
            <SidebarSection label="Feeds" collapsible>
              <SidebarItem icon="rss" label="Fieldnotes" count={4} unread />
            </SidebarSection>
          </div>
          <div className="flex flex-col gap-4">
            <SegmentedControl
              label="Status"
              value={segment}
              onValueChange={setSegment}
              options={[
                { value: "inbox", label: "Inbox", icon: "inbox", count: 12 },
                { value: "read", label: "Read", icon: "check" },
                { value: "archived", label: "Archived", icon: "archive" },
              ]}
            />
            <SegmentedControl
              label="View"
              size="sm"
              value={view}
              onValueChange={setView}
              options={[
                { value: "list", icon: "list", ariaLabel: "List" },
                { value: "board", icon: "board", ariaLabel: "Board" },
              ]}
            />
            <Tabs
              label="API keys"
              value={tab}
              onValueChange={setTab}
              tabs={[
                { value: "keys", label: "Keys", count: 3 },
                { value: "activity", label: "Activity" },
              ]}
            >
              <TabsPanel value="keys">Keys panel</TabsPanel>
              <TabsPanel value="activity">Activity panel</TabsPanel>
            </Tabs>
          </div>
        </div>
      </Section>

      <Section title="Overlays">
        <Line>
          <Menu
            trigger={<Button iconRight="chevronDown">Menu</Button>}
            items={[
              { type: "label", label: "Move to project" },
              { label: "Research", dot: "project-teal", checked: true, onSelect: () => undefined },
              { label: "Side projects", dot: "project-rose", onSelect: () => undefined },
              { type: "separator" },
              { label: "Archive", icon: "archive", kbd: "E", onSelect: () => undefined },
              { label: "Disabled", icon: "copy", disabled: true, onSelect: () => undefined },
              { label: "Delete", icon: "trash", danger: true, onSelect: () => undefined },
            ]}
          />
          <Tooltip label="Archive" kbd="E">
            <Button>Tooltip</Button>
          </Tooltip>
          <Button onClick={() => setDialogOpen(true)}>Dialog</Button>
          <Button onClick={() => setDrawerOpen(true)}>Drawer</Button>
          <Button onClick={() => setPaletteOpen(true)} kbd="⌘ K">
            Palette
          </Button>
          <Button
            onClick={() =>
              toast.show({
                message: "Saved to Inbox",
                tone: "success",
                action: { label: "Undo", onClick: () => undefined },
                secondaryAction: { label: "Open", onClick: () => undefined },
              })
            }
          >
            Toast
          </Button>
          <Button
            onClick={() =>
              toast.show({
                message: "Archived “Designing software”",
                tone: "success",
                duration: 8000,
                action: { label: "Undo", onClick: () => undefined },
              })
            }
          >
            Undo toast
          </Button>
          <Button
            onClick={() => toast.show({ message: "Couldn't reach the server", tone: "danger" })}
          >
            Error toast
          </Button>
        </Line>
        <div className="h-96 overflow-hidden rounded-lg border">
          <SidePanel
            label="Item detail"
            crumb={
              <>
                <Icon name="inbox" size="nav" /> Inbox
              </>
            }
            actions={<IconButton icon="external" label="Open original" />}
            onClose={() => undefined}
            footer={
              <FetchIndicator state="failed" reason="403 Forbidden" onRetry={() => undefined} />
            }
          >
            <h3 className="text-primary text-reader-h1">
              Designing software that stays out of the way
            </h3>
            <div className="reader mt-4">
              <p>
                A good archive is quiet. It keeps what you hand it and gives it back when you{" "}
                <a href="#gallery">ask</a>.
              </p>
              <h2>Saving without deciding</h2>
              <p>
                Inline <code>code</code> and a quote:
              </p>
              <blockquote>Content first, chrome second.</blockquote>
            </div>
          </SidePanel>
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title="Add item"
          description="Paste a link. Hako fetches the rest."
          actions={
            <>
              <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setDialogOpen(false)}>
                Save
              </Button>
            </>
          }
        >
          <Input label="URL" mono placeholder="https://" />
        </Dialog>
        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} title="Menu">
          <div className="flex flex-col gap-0.5 p-3">
            <SidebarItem icon="inbox" label="Inbox" count="12" active />
            <SidebarItem icon="layers" label="All" count="240" />
            <SidebarItem icon="archive" label="Archive" />
          </div>
        </Drawer>
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          groups={[
            {
              label: "Actions",
              items: [
                { id: "add", label: "Add item", icon: "plus", kbd: "A", onSelect: () => undefined },
                { id: "project", label: "New project…", icon: "folder", onSelect: () => undefined },
              ],
            },
            {
              label: "Go to",
              items: [
                { id: "inbox", label: "Inbox", icon: "inbox", onSelect: () => undefined },
                { id: "settings", label: "Settings", icon: "settings", onSelect: () => undefined },
              ],
            },
          ]}
        />
      </Section>

      <Section title="Settings">
        <SettingsSection title="Reading" description="How items open.">
          <SettingsRow
            label="Open in side panel"
            description="Keep the list visible."
            labelId="g-panel"
          >
            <Switch checked={on} onCheckedChange={setOn} aria-labelledby="g-panel" />
          </SettingsRow>
          <SettingsRow label="Export" description="Download everything as JSON.">
            <Button icon="upload">Export</Button>
          </SettingsRow>
        </SettingsSection>
      </Section>
    </>
  );
}

function ThemePanel({ theme }: PanelProps) {
  return (
    <div
      data-theme={theme}
      className="flex flex-col gap-6 rounded-lg border bg-surface p-6 text-primary"
    >
      <p className="text-tertiary text-xs-medium uppercase tracking-wide">{theme}</p>

      <Section title="Icons">
        <div className="grid grid-cols-6 gap-3 sm:grid-cols-10">
          {iconNames.map((name) => (
            <Tooltip key={name} label={name}>
              <span className="grid place-items-center rounded-sm p-1 text-secondary">
                <Icon name={name} size="card" label={name} />
              </span>
            </Tooltip>
          ))}
        </div>
        <Line>
          <Icon name="inbox" size="nav" />
          <Icon name="inbox" size="button" />
          <Icon name="inbox" size="card" />
          <Spinner />
          <Kbd>⌘ K</Kbd>
          <Kbd>J</Kbd>
        </Line>
      </Section>

      <Section title="Buttons">
        <Line>
          <Button variant="primary" icon="plus" kbd="A">
            Add item
          </Button>
          <Button>Import</Button>
          <Button variant="ghost" icon="sort">
            Sort
          </Button>
          <Button variant="danger" icon="trash">
            Delete
          </Button>
          <Button variant="link">Undo</Button>
        </Line>
        <Line>
          <Button variant="primary" size="sm">
            Save
          </Button>
          <Button size="sm" icon="refresh">
            Retry
          </Button>
          <Button variant="primary" loading>
            Saving
          </Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button disabled>Disabled</Button>
        </Line>
        <Line>
          <IconButton icon="archive" label="Archive" kbd="E" />
          <IconButton icon="more" label="More" active />
          <IconButton icon="x" label="Close" size="sm" />
          <IconButton icon="trash" label="Delete" disabled />
        </Line>
      </Section>

      <Section title="Tag table">
        <div className="flex flex-col">
          <TagTableHeader />
          <ul className="flex flex-col gap-px pt-1">
            <TagTableRow
              name="docker"
              nameCell="docker"
              descriptionCell="Containers and images"
              countCell="12"
              lastUsedLabel="Yesterday"
              selected={false}
              onSelectedChange={() => undefined}
              actions={<IconButton icon="more" label="docker actions" size="sm" />}
            />
            <TagTableRow
              name="k8s"
              nameCell={
                <>
                  k8s <TagOriginIcon agent="research-bot" />
                </>
              }
              descriptionCell="—"
              countCell="3"
              lastUsedLabel="2h"
              selected
              suggested
              active
              onSelectedChange={() => undefined}
            />
          </ul>
        </div>
      </Section>

      <Section title="Item parts">
        <Line>
          <TagChip label="rust" />
          <TagChip label="design-systems" size="md" onRemove={() => undefined} />
          <TagChip
            label="calm-tech"
            variant="suggested"
            onAccept={() => undefined}
            onReject={() => undefined}
          />
          <TagOriginIcon agent="research-bot" />
          <ProjectBadge name="Research" color="project-teal" />
          <ProjectBadge name="Inbox zero" color="project-sand" />
          <ProjectBadge name="No color" />
          <ProjectBadge name="Hako" color="project-sky" icon="code" />
          <ProjectBadge name="Compact" color="project-rose" icon="rocket" compact />
        </Line>
        <Line>
          <StatusPill status="inbox" />
          <StatusPill status="read" />
          <StatusPill status="archived" />
          {(["link", "article", "video", "pdf", "post"] as const).map((type) => (
            <TypeIcon key={type} type={type} showLabel />
          ))}
        </Line>
        <Line>
          <FetchIndicator state="pending" />
          <FetchIndicator state="retrying" attempt="2 of 3" />
          <FetchIndicator state="failed" reason="Timed out after 30s" onRetry={() => undefined} />
          <FetchIndicator state="ok" showOk />
          <FetchIndicator state="pending" compact />
          <FetchIndicator state="failed" reason="403 Forbidden" compact />
          <FetchIndicator state="limited" reason="The site asked for a browser check" />
          <FetchIndicator state="limited" reason="The site asked for a browser check" compact />
          <OriginMarker origin="agent" agent="research-bot" />
          <OriginMarker origin="agent" agent="research-bot" compact />
          <OriginMarker origin="user" showUser />
        </Line>
      </Section>

      <Section title="Background jobs">
        <div className="flex max-w-80 flex-col gap-px">
          <ActivityIndicator activeLabel="Fetching 3 items…" failed={2} />
          <ActivityIndicator failed={2} />
          <ActivityIndicator failed={0} />
        </div>
        <ul className="flex max-w-panel-width flex-col">
          <JobRow
            state="queued"
            title="https://arxiv.org/pdf/2405.11963"
            mono
            status="Queued · starts after the current 2"
            time="now"
          />
          <JobRow
            state="running"
            title="https://brandur.org/postgres-queues"
            mono
            status="Extracting text"
            progress={0.6}
            time="4s"
          />
          <JobRow
            state="retrying"
            title="https://jvns.ca/blog/dns-debugging"
            mono
            status="Retrying (2 of 3) · timed out after 30 s"
            time="1m"
          />
          <JobRow
            state="failed"
            title="https://medium.com/@platform-notes/zero-downtime"
            mono
            status="403 Forbidden · the site blocked the fetch"
            actions={
              <Button size="sm" icon="refresh">
                Retry
              </Button>
            }
          />
          <JobRow state="done" title="Local-first software: you own your data" time="24m" />
          <JobRow
            state="cancelled"
            title="https://example.com/skipped"
            mono
            status="Cancelled"
            time="2h"
          />
        </ul>
        <FetchErrorCard
          className="max-w-panel-width"
          title="Couldn't fetch this page"
          explanation="medium.com answered 403 Forbidden. The site blocks automated readers, so Hako has the link but not the text."
          facts={[
            { label: "Response", value: "403 Forbidden", danger: true },
            { label: "Attempts", value: "3 of 3 · gave up" },
            { label: "Last try", value: "Yesterday 18:24" },
          ]}
          actions={
            <>
              <Button variant="primary" icon="refresh">
                Retry
              </Button>
              <Button variant="ghost">Keep as link only</Button>
            </>
          }
        />
        <FetchErrorCard
          className="max-w-panel-width"
          state="limited"
          title="Only the link was saved"
          explanation="reddit.com asked for a browser check, so Hako has the link but not the content."
          facts={[
            { label: "Tried", value: "Reddit's embed, the page, oEmbed, the page's metadata" },
            { label: "Last try", value: "Today 15:40" },
          ]}
          actions={<Button icon="refresh">Try again</Button>}
        />
        <FetchErrorCard
          className="max-w-panel-width"
          state="pending"
          title="Fetching this page…"
          explanation="Extracting text"
        />
      </Section>

      <Section title="Feedback">
        <div className="grid gap-4 sm:grid-cols-2">
          <EmptyState tone="done" title="Inbox zero" description="Everything is sorted." />
          <EmptyState
            icon="tag"
            title="Nothing tagged rust yet"
            description="Items you tag rust show up here."
            action={<Button icon="plus">Add item</Button>}
          />
          <Skeleton variant="row" count={3} />
          <Skeleton variant="card" />
          <Skeleton variant="text" lines={4} />
        </div>
        <TrashRowsDemo />
        <FeedsDemo />
        <ProjectPickersDemo />
      </Section>

      <Interactive />
    </div>
  );
}

export function UiGalleryPage() {
  const theme = useTheme();
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="flex-1 text-primary text-xl">Component gallery</h1>
        <SegmentedControl
          label="Theme"
          size="sm"
          value={theme.choice}
          onValueChange={(next) =>
            theme.setChoice(themeChoices.find((c) => c === next) ?? "system")
          }
          options={[
            { value: "light", icon: "sun", ariaLabel: "Light" },
            { value: "dark", icon: "moon", ariaLabel: "Dark" },
            { value: "system", icon: "monitor", ariaLabel: "System" },
          ]}
        />
      </header>
      <p className="text-secondary text-sm">
        Dev builds only. Both themes render side by side; overlays (menus, dialogs, toasts) follow
        the page theme. Tab through to check focus rings; toggle reduced motion in the OS or
        devtools.
      </p>
      <ThemePanel theme="light" />
      <ThemePanel theme="dark" />
    </div>
  );
}
