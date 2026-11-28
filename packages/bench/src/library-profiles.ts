import type { LibraryProfile } from "./models/library-profile.js";

export const libraryProfiles = {
  tiny: {
    name: "tiny",
    items: 400,
    years: 1,
    projects: 4,
    tags: 30,
    agentKeys: 2,
    feeds: 2,
    entriesPerFeed: 20,
    deletions: 10,
    userOperations: 40,
    jobs: 200,
    smartViews: 2,
  },
  small: {
    name: "small",
    items: 10_000,
    years: 3,
    projects: 12,
    tags: 250,
    agentKeys: 3,
    feeds: 10,
    entriesPerFeed: 200,
    deletions: 300,
    userOperations: 2_000,
    jobs: 5_000,
    smartViews: 6,
  },
  default: {
    name: "default",
    items: 100_000,
    years: 6,
    projects: 30,
    tags: 800,
    agentKeys: 4,
    feeds: 50,
    entriesPerFeed: 400,
    deletions: 3_000,
    userOperations: 20_000,
    jobs: 50_000,
    smartViews: 8,
  },
} satisfies Record<string, LibraryProfile>;

export type LibraryProfileName = keyof typeof libraryProfiles;
