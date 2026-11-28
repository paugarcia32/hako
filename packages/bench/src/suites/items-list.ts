import type { BenchSuite } from "../models/bench-suite.js";

export const itemsListSuite: BenchSuite = {
  name: "items-list",
  cases: ({ store }) => {
    const projectId = store.projects.list()[0]?.id ?? "";
    const firstPage = store.items.list({ filters: [], sort: "newest", groupBy: "none", limit: 50 });
    const last = firstPage.items.at(-1);
    const tagId =
      store.tags.findByNames(firstPage.items.flatMap((item) => item.tags).slice(0, 1))[0]?.id ?? "";
    return [
      {
        name: "newest, first page",
        run: () => store.items.list({ filters: [], sort: "newest", groupBy: "none", limit: 50 }),
      },
      {
        name: "newest, next page",
        run: () =>
          store.items.list({
            filters: [],
            sort: "newest",
            groupBy: "none",
            limit: 50,
            after: last ? [last.createdAt.getTime(), last.id] : undefined,
          }),
      },
      {
        name: "inbox, grouped by type",
        run: () =>
          store.items.list({
            filters: [{ kind: "status", statuses: ["inbox"], negated: false }],
            sort: "newest",
            groupBy: "type",
            limit: 50,
          }),
      },
      {
        name: "one project, by title",
        run: () =>
          store.items.list({
            filters: [{ kind: "project", projectIds: [projectId], negated: false }],
            sort: "title",
            groupBy: "none",
            limit: 50,
          }),
      },
      {
        name: "one tag",
        run: () =>
          store.items.list({
            filters: [{ kind: "tag", tagIds: [tagId], negated: false }],
            sort: "newest",
            groupBy: "none",
            limit: 50,
          }),
      },
      {
        name: "count inbox",
        run: () =>
          store.items.count({ filters: [{ kind: "status", statuses: ["inbox"], negated: false }] }),
      },
    ];
  },
};
